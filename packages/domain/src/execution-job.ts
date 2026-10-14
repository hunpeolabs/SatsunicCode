import type { ExecutionBinding } from "../../contracts/src/execution";
import type { Verdict } from "./execution";
export type JobState =
  | "PREPARED"
  | "DISPATCHING"
  | "UNKNOWN"
  | "QUEUED"
  | "RUNNING"
  | "EVALUATED"
  | "FAILED_INFRA"
  | "CANCELLED";
export type ExecutionJob = {
  ownerUid: string;
  requestId: string;
  payloadHash: string;
  binding: ExecutionBinding;
  mode: "run" | "submit";
  language: string;
  state: JobState;
  revision: number;
  quotaDay: string;
  createdAtMs: number;
  changedAtMs: number;
  verdict?: Verdict;
};
export function terminalJob(state: JobState) {
  return ["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(state);
}
const transitions: Record<JobState, JobState[]> = {
  PREPARED: ["DISPATCHING", "CANCELLED", "FAILED_INFRA"],
  DISPATCHING: ["UNKNOWN", "QUEUED", "RUNNING", "EVALUATED", "FAILED_INFRA"],
  UNKNOWN: ["QUEUED", "RUNNING", "EVALUATED", "FAILED_INFRA"],
  QUEUED: ["RUNNING", "EVALUATED", "FAILED_INFRA"],
  RUNNING: ["EVALUATED", "FAILED_INFRA"],
  EVALUATED: [],
  FAILED_INFRA: [],
  CANCELLED: [],
};
/** Terminal updates are absorbing. Post-dispatch cancellation requires provider reconciliation. */
export function transitionJob(
  job: ExecutionJob,
  next: JobState,
  now: number,
): ExecutionJob {
  if (next === job.state) return job;
  if (!transitions[job.state].includes(next)) throw Error("INVALID_TRANSITION");
  if (!Number.isSafeInteger(now) || now < job.changedAtMs)
    throw Error("INVALID_TIME");
  return { ...job, state: next, revision: job.revision + 1, changedAtMs: now };
}
export function sameBinding(a: ExecutionBinding, b: ExecutionBinding) {
  return (
    a.sourceHash === b.sourceHash &&
    a.problemRevision === b.problemRevision &&
    a.testRevision === b.testRevision &&
    a.runtimeRevision === b.runtimeRevision
  );
}
// Internal result of a trusted grader, never a learner request or raw runner output.
export type TrustedEvaluation = {
  ownerUid: string;
  requestId: string;
  binding: ExecutionBinding;
  verdict: Verdict;
};
export function applyTrustedEvaluation(
  job: ExecutionJob,
  result: TrustedEvaluation,
  now: number,
) {
  if (job.ownerUid !== result.ownerUid || job.requestId !== result.requestId)
    throw Error("WRONG_EVALUATION_JOB");
  if (!sameBinding(job.binding, result.binding))
    throw Error("STALE_EVALUATION");
  if (
    ![
      "ACCEPTED",
      "WRONG_ANSWER",
      "COMPILE_ERROR",
      "RUNTIME_ERROR",
      "TIME_LIMIT",
      "MEMORY_LIMIT",
    ].includes(result.verdict)
  )
    throw Error("INVALID_VERDICT");
  if (job.state === "EVALUATED") {
    if (job.verdict !== result.verdict) throw Error("CONFLICTING_EVALUATION");
    return job;
  }
  return { ...transitionJob(job, "EVALUATED", now), verdict: result.verdict };
}
export function earnsVerifiedSolve(job: ExecutionJob) {
  return (
    job.mode === "submit" &&
    job.state === "EVALUATED" &&
    job.verdict === "ACCEPTED"
  );
}
export function publicJob(job: ExecutionJob) {
  return {
    requestId: job.requestId,
    problemRevision: job.binding.problemRevision,
    language: job.language,
    mode: job.mode,
    state: job.state,
    revision: job.revision,
    createdAtMs: job.createdAtMs,
    changedAtMs: job.changedAtMs,
    ...(job.verdict ? { verdict: job.verdict } : {}),
  };
}
