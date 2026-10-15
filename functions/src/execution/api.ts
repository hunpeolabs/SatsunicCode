import type { Firestore } from "firebase-admin/firestore";
import { randomInt } from "node:crypto";
import { HttpsError } from "firebase-functions/v2/https";
import { z } from "zod/v3";
import { dsaExecutionInputSchema, dsaCapabilitiesInputSchema, executionJobQuerySchema,
  dsaExecutionJobResultSchema, dsaCapabilitiesResultSchema, dsaExecutionCancelResultSchema,
  type DsaExecutionJobResult, type DsaCapabilitiesResult, type DsaExecutionCancelResult } from "../../../packages/contracts/src/execution";
import { dsaExecutionActor, type DsaCallableInput } from "./actor";
import { ExecutionCoordinator } from "./coordinator";
import { captureExecutionProvider, type ConfiguredExecutionProvider } from "./controller";
import { ProofAuthority, type ExecutionProofVerifier, type DsaProofVerifierPort } from "./proofs";
import type { DsaExecutionRegistrationPort } from "./registration";
import type { DsaRegistrationPort } from "../studio-dsa";

const instant = z.number().int().min(1).max(8_640_000_000_000_000);
export const dsaReadRateSchema = z.object({ format: z.literal("v1"), windowStartMs: z.number().int().min(0).max(8_640_000_000_000_000),
  count: z.number().int().min(1).max(60), lastAtMs: instant }).strict().superRefine((r, ctx) => {
  if (r.windowStartMs % 60000 !== 0 || r.lastAtMs < r.windowStartMs || r.lastAtMs >= r.windowStartMs + 60000)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_RATE_WINDOW" });
});
export function nextDsaReadRate(raw: unknown, now: number) {
  instant.parse(now); const windowStartMs = Math.floor(now / 60000) * 60000;
  const old = raw === undefined ? undefined : dsaReadRateSchema.parse(raw);
  if (old && now < old.lastAtMs) throw Error("RATE_CLOCK_REVERSED");
  const count = old?.windowStartMs === windowStartMs ? old.count + 1 : 1;
  if (count > 60) throw Error("READ_RATE_EXCEEDED");
  return dsaReadRateSchema.parse({ format: "v1", windowStartMs, count, lastAtMs: now });
}
export async function consumeDsaReadRate(db: Firestore, ownerUid: string, clock: () => number) {
  z.string().regex(/^[A-Za-z0-9_-]{1,128}$/).parse(ownerUid);
  const ref = db.doc(`executionApiRates/${ownerUid}`);
  const started = instant.parse(clock()), windowStartMs = Math.floor(started / 60000) * 60000;
  // Sixty fixed single-use slots spread writes across documents. This undeployed API previously
  // serialized every status observation onto one hot counter. No query/index or cleanup growth.
  // A legacy active counter fails closed during rolling deployment instead of granting extra reads.
  const initial = randomInt(60);
  for (let offset = 0; offset < 60; offset++) {
    const slot = ref.collection("slots").doc(String((initial + offset) % 60));
    const admitted = await db.runTransaction(async tx => {
      const [legacy, existing] = await Promise.all([tx.get(ref), tx.get(slot)]);
      const now = instant.parse(clock());
      if (now < started) throw Error("RATE_CLOCK_REVERSED");
      if (Math.floor(now / 60000) * 60000 !== windowStartMs) throw Error("RATE_WINDOW_CHANGED");
      if (legacy.exists) {
        const old = dsaReadRateSchema.parse(legacy.data());
        if (now < old.lastAtMs) throw Error("RATE_CLOCK_REVERSED");
        if (old.windowStartMs === windowStartMs) throw Error("READ_RATE_EXCEEDED");
      }
      if (existing.exists) {
        const old = dsaReadRateSchema.parse(existing.data());
        if (old.count !== 1 || now < old.lastAtMs) throw Error("INVALID_RATE_SLOT");
        if (old.windowStartMs === windowStartMs) return false;
      }
      tx.set(slot, dsaReadRateSchema.parse({ format: "v1", windowStartMs, count: 1, lastAtMs: now }));
      return true;
    });
    if (admitted) return;
  }
  throw Error("READ_RATE_EXCEEDED");
}
function parseRequest<T>(schema: z.ZodType<T>, data: unknown): T {
  try { return schema.parse(data); } catch { throw new HttpsError("invalid-argument", "INVALID_DSA_REQUEST"); }
}
/** Never serialize raw exceptions, private policy paths, source, provider IDs or financial records. */
export function dsaExecutionError(error: unknown): HttpsError {
  const code = error instanceof Error ? error.message : "";
  if (code === "REQUEST_CONFLICT") return new HttpsError("already-exists", "REQUEST_CONFLICT");
  if (code === "VERCEL_GLOBAL_CAPACITY_FULL") return new HttpsError("resource-exhausted", "EXECUTION_CAPACITY_UNAVAILABLE");
  if (code === "READ_RATE_EXCEEDED") return new HttpsError("resource-exhausted", "REQUEST_RATE_LIMIT");
  if (["UNSUPPORTED_BINDING", "NOT_PUBLISHED", "PUBLIC_RUN_FIXTURE_UNAVAILABLE", "DSA_POLICY_UNAVAILABLE",
    "DSA_READINESS_UNAVAILABLE", "DSA_CONFIGURATION_UNAVAILABLE", "PROVIDER_PORT_UNAVAILABLE", "QUALIFICATION_UNAVAILABLE",
    "UNQUALIFIED_INTERFACE", "ADMISSION_DISABLED", "MONTHLY_BUDGET_EXCEEDED", "QUOTA_EXCEEDED",
    "PRIOR_OR_FUTURE_LIABILITY", "DSA_PROTOCOL_REQUIRED"].includes(code))
    return new HttpsError("failed-precondition", "EXECUTION_UNAVAILABLE");
  return new HttpsError("unavailable", "EXECUTION_OBSERVATION_UNAVAILABLE");
}
async function safe<T>(operation: () => Promise<T>): Promise<T> {
  try { return await operation(); } catch (error) { throw dsaExecutionError(error); }
}
export type DsaExecutionApi = Readonly<{
  createRun(request: DsaCallableInput): Promise<DsaExecutionJobResult>;
  createSubmission(request: DsaCallableInput): Promise<DsaExecutionJobResult>;
  capabilities(request: DsaCallableInput): Promise<DsaCapabilitiesResult>;
  status(request: DsaCallableInput): Promise<DsaExecutionJobResult>;
  cancel(request: DsaCallableInput): Promise<DsaExecutionCancelResult>;
}>;
/** Inert composition only. No Functions entry/onCall binding, default adapter, credentials or background worker. */
export function createDsaExecutionApi(deps: Readonly<{ db: Firestore; clock?: () => number;
  executions: DsaExecutionRegistrationPort; publications: DsaRegistrationPort;
  limits: Readonly<{ daily: number; concurrent: number }>;
  verifier?: ExecutionProofVerifier; dsaVerifier?: DsaProofVerifierPort; provider?: ConfiguredExecutionProvider }>): DsaExecutionApi {
  const clock = deps.clock ?? Date.now, proofs = new ProofAuthority(deps.verifier, deps.dsaVerifier), provider = captureExecutionProvider(deps.provider);
  const limits = deps.limits ? Object.freeze({ daily: deps.limits.daily, concurrent: deps.limits.concurrent }) : undefined;
  const coordinator = new ExecutionCoordinator(deps.db, clock, proofs, new Set(), {
    executions: deps.executions, publications: deps.publications, provider, ...(limits ? { limits } : {}),
  });
  const create = async (request: DsaCallableInput, mode: "run" | "submit") => {
    const owner = dsaExecutionActor(request), input = parseRequest(dsaExecutionInputSchema, request.data);
    if (input.mode !== mode) throw new HttpsError("invalid-argument", "INVALID_DSA_MODE");
    return safe(async () => {
      const prepared = await coordinator.prepareDsa(owner, input);
      return dsaExecutionJobResultSchema.parse(prepared.job);
    });
  };
  return Object.freeze({
    createRun: (request: DsaCallableInput) => create(request, "run"),
    createSubmission: (request: DsaCallableInput) => create(request, "submit"),
    async capabilities(request: DsaCallableInput) {
      const owner = dsaExecutionActor(request), input = parseRequest(dsaCapabilitiesInputSchema, request.data);
      return safe(async () => { await consumeDsaReadRate(deps.db, owner, clock);
        return dsaCapabilitiesResultSchema.parse(await coordinator.capabilitiesDsa(owner, input)); });
    },
    async status(request: DsaCallableInput) {
      const owner = dsaExecutionActor(request), query = parseRequest(executionJobQuerySchema, request.data);
      return safe(async () => { await consumeDsaReadRate(deps.db, owner, clock);
        return dsaExecutionJobResultSchema.parse(await coordinator.readDsaJob(owner, query)); });
    },
    async cancel(request: DsaCallableInput) {
      const owner = dsaExecutionActor(request), query = parseRequest(executionJobQuerySchema, request.data);
      return safe(async () => { await consumeDsaReadRate(deps.db, owner, clock);
        return dsaExecutionCancelResultSchema.parse(await coordinator.cancelDsaPrepared(owner, query)); });
    },
  });
}
