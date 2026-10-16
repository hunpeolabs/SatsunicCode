import type { ExecutionJob } from "../../../packages/domain/src/execution-job";
import {
  parseOwnedAttempt,
  metadataHash,
  type ResultCertificate,
} from "../execution/proofs";
import { ATOMIC_COORDINATION_OWNER } from "../execution/ownership";
/** Same retained-attempt binding checked by the execution read path; no provider calls. */
export function matchesRetainedAttempt(
  raw: unknown,
  job: ExecutionJob,
  c: ResultCertificate,
): boolean {
  try {
    const a = parseOwnedAttempt(raw);
    return (
      a.coordinationOwner === ATOMIC_COORDINATION_OWNER &&
      a.ownerUid === job.ownerUid &&
      a.requestId === job.requestId &&
      a.gateState === "CONSUMED" &&
      c.policyHash === a.policyHash &&
      c.attemptId === a.attemptId &&
      c.dispatchId === a.dispatchId &&
      c.sourceHash === job.binding.sourceHash &&
      c.suiteDigest === a.policy.suiteDigest &&
      c.runtimeRevision === a.policy.binding.runtimeRevision &&
      c.runtimeRevision === job.binding.runtimeRevision &&
      c.imageId === a.policy.imageId &&
      c.qualificationId === a.policy.qualificationId &&
      c.comparisonRevision === a.policy.comparisonRevision &&
      c.graderRevision === a.policy.graderRevision &&
      c.entrypointHash === a.policy.entrypointHash &&
      c.harnessHash === a.policy.harnessHash &&
      c.protocolHash === a.policy.protocolHash &&
      c.dispatchAuthorizedAtMs === a.consumedAtMs &&
      metadataHash(c.native ?? null) ===
        metadataHash(a.policy.native ?? null) &&
      metadataHash(c.vercel ?? null) ===
        metadataHash(a.policy.vercel ?? null) &&
      c.result.kind === job.state &&
      c.result.kind === "EVALUATED" &&
      c.result.verdict === job.verdict
    );
  } catch {
    return false;
  }
}
