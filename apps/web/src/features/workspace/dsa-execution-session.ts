import {
  dsaCapabilitiesInputSchema,
  dsaCapabilitiesResultSchema,
  dsaExecutionInputSchema,
  dsaExecutionJobResultSchema,
  dsaExecutionCancelResultSchema,
  executionJobQuerySchema,
  type DsaCapabilitiesInput,
  type DsaCapabilitiesResult,
  type DsaExecutionInput,
  type DsaExecutionJobSnapshot,
} from "../../../../../packages/contracts/src/execution";

import { DsaSessionRequired, DsaRequestNotSent } from "./dsa-execution-errors";
export interface DsaExecutionClientPort {
  capabilities(input: DsaCapabilitiesInput): Promise<unknown>;
  create(input: DsaExecutionInput): Promise<unknown>;
  read(input: { requestId: string }): Promise<unknown>;
  cancel(input: { requestId: string }): Promise<unknown>;
}
export type ExecutionView = Readonly<{
  status:
    | "empty"
    | "checking"
    | "unavailable"
    | "pending"
    | "unknown"
    | "terminal"
    | "error"
    | "invalid"
    | "auth-required";
  busy: boolean;
  capabilities?: DsaCapabilitiesResult;
  job?: DsaExecutionJobSnapshot;
  elapsedMs?: number;
}>;
type Pending = {
  requestId: string;
  sourceHash: string;
  mode: "run" | "submit";
};
const terminal = (job: DsaExecutionJobSnapshot) =>
  ["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(job.state);
const hash = async (value: string) =>
  Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");

/** Client correlation only; authentication, exact publication, policy and verdict authority remain server-side.
 * Journal contains only request ID/mode/source digest. Source stays in the existing draft store. */
export async function createDsaExecutionSession(
  owner: string,
  rawContext: unknown,
  port: DsaExecutionClientPort,
  journal: Pick<Storage, "getItem" | "setItem" | "removeItem">,
  options: {
    monotonic?: () => number;
    uuid?: () => string;
    digest?: (s: string) => Promise<string>;
  } = {},
) {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(owner) || owner === "guest")
    throw Error("AUTHENTICATED_OWNER_REQUIRED");
  const context = dsaCapabilitiesInputSchema.parse(rawContext),
    digest = options.digest ?? hash,
    rawMonotonic = options.monotonic ?? (() => performance.now()),
    uuid = options.uuid ?? (() => crypto.randomUUID());
  let lastMonotonic = 0,
    clockFaulted = false;
  const monotonic = () => {
    const now = rawMonotonic();
    if (!Number.isFinite(now) || now < lastMonotonic) clockFaulted = true;
    if (clockFaulted) return Infinity;
    lastMonotonic = now;
    return now;
  };
  const key = `feedcode-execution-v1:${await digest(JSON.stringify([owner, context]))}`;
  let view: ExecutionView = Object.freeze({ status: "empty", busy: false }),
    active: Pending | undefined,
    disposed = false,
    started: number | undefined,
    capabilityDeadline = 0,
    journalLocked = false;
  const listeners = new Set<() => void>();
  const publish = (patch: Partial<ExecutionView>) => {
    if (!disposed) {
      view = Object.freeze({ ...view, ...patch });
      for (const fn of listeners) fn();
    }
  };
  const parsePending = (raw: string): Pending => {
    if (raw.length > 512) throw Error("INVALID_EXECUTION_JOURNAL");
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (
      Object.keys(data).sort().join() !== "mode,requestId,sourceHash" ||
      !/^[a-f0-9]{64}$/.test(String(data.sourceHash)) ||
      (data.mode !== "run" && data.mode !== "submit")
    )
      throw Error("INVALID_EXECUTION_JOURNAL");
    executionJobQuerySchema.parse({ requestId: data.requestId });
    return data as Pending;
  };
  function accept(raw: unknown) {
    if (disposed) return;
    const result = dsaExecutionJobResultSchema.parse(raw);
    if (!active) throw Error("NO_EXECUTION_REQUEST");
    if (result.kind === "NOT_FOUND") {
      if (result.requestId !== active.requestId)
        throw Error("FOREIGN_EXECUTION_RESULT");
      // Absence during an uncertain admission is not proof that the earlier request cannot commit.
      publish({ status: "unknown" });
      return;
    }
    const job = result.job;
    if (
      job.requestId !== active.requestId ||
      job.sourceHash !== active.sourceHash ||
      job.mode !== active.mode ||
      job.problemRevision !== context.problemRevision ||
      job.publicArtifactHash !== context.publicArtifactHash ||
      job.hashFormat !== context.hashFormat ||
      job.interface !== context.interface ||
      job.language !== context.language ||
      (job.mode === "run" &&
        job.publicExampleOrdinal !== context.publicExampleOrdinal)
    )
      throw Error("FOREIGN_EXECUTION_RESULT");
    if (view.job && job.revision < view.job.revision) return;
    if (
      view.job &&
      job.revision === view.job.revision &&
      JSON.stringify(job) !== JSON.stringify(view.job)
    )
      throw Error("CONFLICTING_EXECUTION_RESULT");
    const elapsed = started === undefined ? undefined : monotonic() - started;
    if (elapsed !== undefined && (!Number.isFinite(elapsed) || elapsed < 0))
      throw Error("INVALID_EXECUTION_CLOCK");
    publish({
      job,
      status: terminal(job)
        ? "terminal"
        : job.state === "UNKNOWN"
          ? "unknown"
          : "pending",
      ...(elapsed === undefined ? {} : { elapsedMs: elapsed }),
    });
    if (terminal(job)) {
      try {
        journal.removeItem(key);
      } catch {
        /* Completed requests remain read-only if storage fails. */
      }
    }
  }
  try {
    const saved = journal.getItem(key);
    if (saved) {
      active = parsePending(saved);
      publish({ status: "unknown" });
    }
  } catch {
    journalLocked = true;
    publish({ status: "error" });
  }
  const beginBusy = () => {
    if (disposed || view.busy) return false;
    publish({ busy: true });
    return true;
  };
  async function refresh() {
    if (!beginBusy()) return;
    if (!active) publish({ status: "checking" });
    try {
      const began = monotonic();
      const caps = dsaCapabilitiesResultSchema.parse(
        await port.capabilities(context),
      );
      if (disposed) return;
      const now = monotonic();
      capabilityDeadline = began + (caps.expiresAtMs - caps.checkedAtMs);
      if (
        [
          "problemRevision",
          "hashFormat",
          "publicArtifactHash",
          "interface",
          "language",
          "publicExampleOrdinal",
        ].some(
          (k) =>
            caps[k as keyof DsaCapabilitiesResult] !==
            context[k as keyof DsaCapabilitiesInput],
        ) ||
        !Number.isFinite(now) ||
        now < began ||
        now >= capabilityDeadline
      )
        throw Error("STALE_CAPABILITIES");
      publish({
        capabilities: caps,
        ...(active
          ? {}
          : {
              status: journalLocked
                ? ("error" as const)
                : caps.run.available || caps.submit.available
                  ? ("empty" as const)
                  : ("unavailable" as const),
            }),
      });
    } catch (error) {
      publish({
        ...(error instanceof DsaSessionRequired
          ? { status: "auth-required" as const }
          : !active
            ? { status: "unavailable" as const }
            : {}),
        capabilities: undefined,
      });
    } finally {
      publish({ busy: false });
    }
  }
  async function start(mode: "run" | "submit", source: string) {
    if (
      disposed ||
      view.busy ||
      view.status === "auth-required" ||
      journalLocked ||
      (active && (!view.job || !terminal(view.job)))
    )
      return;
    const caps = view.capabilities;
    if (!caps || monotonic() >= capabilityDeadline || !caps[mode].available) {
      publish({ status: "unavailable" });
      return;
    }
    if (!beginBusy()) return;
    let input: DsaExecutionInput;
    try {
      const { publicExampleOrdinal, ...base } = context;
      input = dsaExecutionInputSchema.parse({
        ...base,
        mode,
        source,
        requestId: uuid(),
        ...(mode === "run" ? { publicExampleOrdinal } : {}),
      });
      const sourceHash = await digest(source);
      if (disposed) return;
      if (!/^[a-f0-9]{64}$/.test(sourceHash))
        throw Error("INVALID_SOURCE_DIGEST");
      if (monotonic() >= capabilityDeadline) {
        publish({ status: "unavailable", busy: false });
        return;
      }
      const pending: Pending = { requestId: input.requestId, sourceHash, mode };
      try {
        journal.setItem(key, JSON.stringify(pending));
      } catch {
        journalLocked = true;
        publish({ status: "error", busy: false });
        return;
      }
      active = pending;
      started = monotonic();
      publish({ status: "pending", job: undefined, elapsedMs: undefined });
    } catch {
      publish({ status: "invalid", busy: false });
      return;
    }
    try {
      accept(await port.create(input));
    } catch (error) {
      if (error instanceof DsaRequestNotSent && !disposed) {
        try {
          journal.removeItem(key);
          active = undefined;
          started = undefined;
        } catch {
          journalLocked = true;
        }
      }
      publish({
        status:
          error instanceof DsaSessionRequired ? "auth-required" : "unknown",
      });
    } finally {
      publish({ busy: false });
    }
  }
  async function observe() {
    if (!active || !beginBusy()) return;
    try {
      accept(await port.read({ requestId: active.requestId }));
    } catch (error) {
      publish({
        status:
          error instanceof DsaSessionRequired ? "auth-required" : "unknown",
      });
    } finally {
      publish({ busy: false });
    }
  }
  async function cancel() {
    if (!active || !view.job || view.job.state !== "PREPARED" || !beginBusy())
      return;
    try {
      const result = dsaExecutionCancelResultSchema.parse(
        await port.cancel({ requestId: active.requestId }),
      );
      accept(
        result.kind === "NOT_FOUND"
          ? {
              schemaVersion: "dsa-execution-job-v1",
              kind: "NOT_FOUND",
              requestId: result.requestId,
            }
          : {
              schemaVersion: "dsa-execution-job-v1",
              kind: "FOUND",
              job: result.job,
            },
      );
    } catch (error) {
      publish({
        status:
          error instanceof DsaSessionRequired ? "auth-required" : "unknown",
      });
    } finally {
      publish({ busy: false });
    }
  }
  return Object.freeze({
    snapshot: () => view,
    subscribe: (fn: () => void) => {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    refresh,
    start,
    observe,
    cancel,
    hasRequest: () => !disposed && active !== undefined,
    dispose: () => {
      disposed = true;
      listeners.clear();
    },
    canStart: (mode: "run" | "submit") =>
      !disposed &&
      !journalLocked &&
      view.status !== "auth-required" &&
      !view.busy &&
      (!active || (!!view.job && terminal(view.job))) &&
      !!view.capabilities &&
      monotonic() < capabilityDeadline &&
      view.capabilities[mode].available,
  });
}
export type DsaExecutionSession = Awaited<
  ReturnType<typeof createDsaExecutionSession>
>;
