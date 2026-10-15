import { createHash } from "node:crypto";
import { type Firestore, FieldValue } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { coordinationOwnerSchema, requireAtomicOwnership, requireStandaloneOwnership, type ExecutionOwnership } from "./ownership";
import {
  executionInputSchema,
  type ExecutionInput,
} from "../../../packages/contracts/src";
import { executionBindingSchema } from "../../../packages/contracts/src/execution";
import {
  applyTrustedEvaluation,
  earnsVerifiedSolve,
  publicJob,
  terminalJob,
  transitionJob,
  type ExecutionJob,
  type JobState,
  type TrustedEvaluation,
} from "../../../packages/domain/src/execution-job";

export type ReviewedExecutionPolicy = {
  problemRevision: ExecutionInput["problemRevision"];
  testRevision: string;
  runtimeRevision: string;
  language: ExecutionInput["language"];
};
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");

const storedJobSchema = z.object({
  coordinationOwner: coordinationOwnerSchema,
  ownerUid: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/),
  requestId: z.string().uuid(),
  payloadHash: z.string().regex(/^[a-f0-9]{64}$/),
  binding: executionBindingSchema,
  mode: z.enum(["run", "submit"]),
  language: z.enum(["javascript", "typescript", "python", "java"]),
  state: z.enum(["PREPARED", "DISPATCHING", "UNKNOWN", "QUEUED", "RUNNING", "EVALUATED", "FAILED_INFRA", "CANCELLED"]),
  revision: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER),
  quotaDay: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  createdAtMs: z.number().int().positive().max(8_640_000_000_000_000),
  changedAtMs: z.number().int().positive().max(8_640_000_000_000_000),
  verdict: z.enum(["ACCEPTED", "WRONG_ANSWER", "COMPILE_ERROR", "RUNTIME_ERROR", "TIME_LIMIT", "MEMORY_LIMIT"]).optional(),
}).strict().superRefine((job, context) => {
  const validCreated = Number.isSafeInteger(job.createdAtMs) &&
    job.createdAtMs > 0 && job.createdAtMs <= 8_640_000_000_000_000;
  if (
    !validCreated ||
    job.changedAtMs < job.createdAtMs ||
    (validCreated && job.quotaDay !== new Date(job.createdAtMs).toISOString().slice(0, 10)) ||
    (job.state === "PREPARED" ? job.revision !== 0 : job.revision < 1) ||
    (job.state === "EVALUATED") !== (job.verdict !== undefined)
  ) context.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_EXECUTION_JOB" });
});

export type StoredExecutionJob = ExecutionJob & ExecutionOwnership;
export function storedExecutionJob(raw: unknown, ownerUid: string, requestId: string): StoredExecutionJob {
  const job = storedJobSchema.parse(raw);
  if (job.ownerUid !== ownerUid || job.requestId !== requestId) throw Error("OWNER_MISMATCH");
  return job;
}

export function executionCounter(raw: unknown, field: "active" | "count"): number {
  if (raw === undefined) return 0;
  const value = z.object({ [field]: z.number().int().min(0).max(Number.MAX_SAFE_INTEGER) }).safeParse(raw);
  if (!value.success) throw Error("INVALID_QUOTA");
  return value.data[field]!;
}

export function admitExecutionQuota(
  rawQuota: unknown,
  rawDay: unknown,
  limits: { daily: number; concurrent: number },
) {
  if (![limits.daily, limits.concurrent].every((n) => Number.isSafeInteger(n) && n > 0))
    throw Error("INVALID_RESERVATION");
  const active = executionCounter(rawQuota, "active"), count = executionCounter(rawDay, "count");
  if (active >= limits.concurrent || count >= limits.daily) throw Error("QUOTA_EXCEEDED");
  return { active: active + 1, count: count + 1 };
}
export function executionIdentity(
  ownerUid: string,
  raw: unknown,
  policy: ReviewedExecutionPolicy,
  now: number,
): ExecutionJob {
  if (
    !/^[a-zA-Z0-9_-]{1,128}$/.test(ownerUid) ||
    !Number.isSafeInteger(now) ||
    now <= 0
  )
    throw Error("INVALID_IDENTITY");
  const input = executionInputSchema.parse(raw);
  if (
    input.problemRevision !== policy.problemRevision ||
    input.language !== policy.language
  )
    throw Error("POLICY_MISMATCH");
  const binding = executionBindingSchema.parse({
    sourceHash: hash(input.source),
    problemRevision: input.problemRevision,
    testRevision: policy.testRevision,
    runtimeRevision: policy.runtimeRevision,
  });
  // Ordered fields bind retries to exactly the original request, including custom input.
  const payloadHash = hash(
    JSON.stringify([
      ownerUid,
      input.mode,
      input.language,
      binding.sourceHash,
      binding.problemRevision,
      binding.testRevision,
      binding.runtimeRevision,
      input.customInput ?? null,
    ]),
  );
  return {
    ownerUid,
    requestId: input.requestId,
    payloadHash,
    binding,
    mode: input.mode,
    language: input.language,
    state: "PREPARED",
    revision: 0,
    quotaDay: new Date(now).toISOString().slice(0, 10),
    createdAtMs: now,
    changedAtMs: now,
  };
}
/** Dormant trusted service. Not exported as a callable and never runs candidate code. */
export class ExecutionLedger {
  constructor(private db: Firestore) {}
  private jobRef(owner: string, requestId: string) {
    if (
      !/^[a-zA-Z0-9_-]{1,128}$/.test(owner) ||
      !/^[a-f0-9-]{36}$/i.test(requestId)
    )
      throw Error("INVALID_IDENTITY");
    return this.db.doc(`executionOwners/${owner}/jobs/${requestId}`);
  }
  async reserve(
    job: ExecutionJob,
    limits: { daily: number; concurrent: number },
  ) {
    if (
      ![limits.daily, limits.concurrent].every(
        (n) => Number.isSafeInteger(n) && n > 0,
      ) ||
      job.state !== "PREPARED"
    )
      throw Error("INVALID_RESERVATION");
    const checked = storedExecutionJob(job, job.ownerUid, job.requestId);
    requireStandaloneOwnership(checked);
    job = checked;
    const ref = this.jobRef(job.ownerUid, job.requestId),
      quotaRef = this.db.doc(`executionOwners/${job.ownerUid}`),
      dayRef = quotaRef.collection("days").doc(job.quotaDay);
    return this.db.runTransaction(async (tx) => {
      const [existing, quota, day] = await Promise.all([
        tx.get(ref),
        tx.get(quotaRef),
        tx.get(dayRef),
      ]);
      if (existing.exists) {
        const previous = storedExecutionJob(existing.data(), job.ownerUid, job.requestId);
        requireStandaloneOwnership(previous);
        if (previous.payloadHash !== job.payloadHash)
          throw Error("REQUEST_CONFLICT");
        return previous;
      }
      const nextQuota = admitExecutionQuota(quota.data(), day.data(), limits);
      tx.create(ref, job);
      tx.set(quotaRef, { active: nextQuota.active }, { merge: true });
      tx.set(dayRef, { count: nextQuota.count });
      return job;
    });
  }
  // Only the winner may perform external I/O after rechecking current provider authority.
  // UNKNOWN and DISPATCHING cannot be claimed again, including after a process restart.
  async claim(owner: string, requestId: string, now: number) {
    const ref = this.jobRef(owner, requestId);
    return this.db.runTransaction(async (tx) => {
      const snapshot = await tx.get(ref);
      if (!snapshot.exists) throw Error("NOT_FOUND");
      const current = storedExecutionJob(snapshot.data(), owner, requestId);
      requireStandaloneOwnership(current);
      if (current.ownerUid !== owner || current.requestId !== requestId)
        throw Error("OWNER_MISMATCH");
      if (current.state !== "PREPARED") return false;
      tx.set(ref, transitionJob(current, "DISPATCHING", now));
      return true;
    });
  }
  async transition(
    owner: string,
    requestId: string,
    next: Exclude<JobState, "PREPARED" | "DISPATCHING" | "EVALUATED">,
    now: number,
  ) {
    if (
      !["UNKNOWN", "QUEUED", "RUNNING", "FAILED_INFRA", "CANCELLED"].includes(
        next,
      )
    )
      throw Error("INVALID_OPERATION");
    return this.update(owner, requestId, now, (job) =>
      transitionJob(job, next, now),
    );
  }
  /** Caller must be an authenticated trusted grader with verified full binding; no HTTP export. */
  async evaluate(
    owner: string,
    requestId: string,
    evaluation: TrustedEvaluation,
    now: number,
  ) {
    return this.update(owner, requestId, now, (job) =>
      applyTrustedEvaluation(job, evaluation, now),
    );
  }
  private async update(
    owner: string,
    requestId: string,
    now: number,
    reduce: (job: ExecutionJob) => ExecutionJob,
  ) {
    const ref = this.jobRef(owner, requestId),
      quotaRef = this.db.doc(`executionOwners/${owner}`);
    return this.db.runTransaction(async (tx) => {
      const snapshot = await tx.get(ref);
      if (!snapshot.exists) throw Error("NOT_FOUND");
      const current = storedExecutionJob(snapshot.data(), owner, requestId);
      requireStandaloneOwnership(current);
      const next = reduce(current);
      if (current.ownerUid !== owner || current.requestId !== requestId)
        throw Error("OWNER_MISMATCH");
      if (next === current) return publicJob(current);
      storedExecutionJob(next, owner, requestId);
      const terminal = terminalJob(next.state),
        quota = terminal ? await tx.get(quotaRef) : null;
      const progressRef = this.db.doc(
        `users/${owner}/verifiedProgress/${next.binding.problemRevision}`,
      );
      const progress = earnsVerifiedSolve(next)
        ? await tx.get(progressRef)
        : null;
      if (
        terminal &&
        (!Number.isSafeInteger(quota?.data()?.active) ||
          quota!.data()!.active < 1)
      )
        throw Error("INVALID_QUOTA");
      tx.set(ref, next);
      if (terminal)
        tx.set(quotaRef, { active: FieldValue.increment(-1) }, { merge: true });
      if (next.state === "EVALUATED" && next.mode === "submit") {
        tx.create(this.db.doc(`users/${owner}/submissions/${requestId}`), {
          ownerUid: owner,
          problemRevision: next.binding.problemRevision,
          verdict: next.verdict,
          language: next.language,
          sourceHash: next.binding.sourceHash,
          testRevision: next.binding.testRevision,
          runtimeRevision: next.binding.runtimeRevision,
          createdDate: FieldValue.serverTimestamp(),
          schemaVersion: 1,
        });
      }
      if (progress && !progress.exists)
        tx.create(progressRef, {
          ownerUid: owner,
          problemRevision: next.binding.problemRevision,
          firstAcceptedRequestId: requestId,
          acceptedAtMs: now,
          evidence: "TRUSTED_SUBMISSION",
          schemaVersion: 1,
        });
      return publicJob(next);
    });
  }
  async status(owner: string, requestId: string) {
    const snapshot = await this.jobRef(owner, requestId).get();
    if (!snapshot.exists || snapshot.data()?.ownerUid !== owner)
      throw Error("NOT_FOUND");
    return publicJob(storedExecutionJob(snapshot.data(), owner, requestId));
  }
}

/** Pure terminal plan. The owning transaction must validate proof/integrity and apply all writes jointly. */
export function planOwnedTerminal(job: ExecutionJob, result:
  { kind: "EVALUATED"; verdict: TrustedEvaluation["verdict"] } | { kind: "FAILED_INFRA" }, now: number) {
  requireAtomicOwnership(job);
  const next = result.kind === "EVALUATED" ? applyTrustedEvaluation(job, {
    ownerUid: job.ownerUid, requestId: job.requestId, binding: job.binding, verdict: result.verdict,
  }, now) : transitionJob(job, "FAILED_INFRA", now);
  const checked = storedExecutionJob(next, job.ownerUid, job.requestId);
  return { job: checked,
    submission: checked.state === "EVALUATED" && checked.mode === "submit" ? {
      ownerUid: checked.ownerUid, problemRevision: checked.binding.problemRevision, verdict: checked.verdict!,
      language: checked.language, sourceHash: checked.binding.sourceHash, testRevision: checked.binding.testRevision,
      runtimeRevision: checked.binding.runtimeRevision, schemaVersion: 1,
    } : null,
    progress: earnsVerifiedSolve(checked) ? { ownerUid: checked.ownerUid, problemRevision: checked.binding.problemRevision,
      firstAcceptedRequestId: checked.requestId, acceptedAtMs: now, evidence: "TRUSTED_SUBMISSION", schemaVersion: 1,
    } : null };
}
