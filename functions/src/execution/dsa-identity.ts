import { createHash } from "node:crypto";
import { z } from "zod/v3";
import {
  dsaExecutionContextSchema, dsaExecutionInputSchema, executionBindingSchema,
  type DsaExecutionContext, type DsaExecutionInput,
} from "../../../packages/contracts/src/execution";
import { sameBinding, type ExecutionJob } from "../../../packages/domain/src/execution-job";

// Pure internal identity support. No coordinator admission, authority lookup, provider or code execution.
const ownerSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const sha = z.string().regex(/^[a-f0-9]{64}$/);
const instant = z.number().int().min(1).max(8_640_000_000_000_000);
const hash = (text: string) => createHash("sha256").update(text, "utf8").digest("hex");

export const dsaResolvedIdentityPolicySchema = z.object({
  selection: dsaExecutionContextSchema,
  registrationDigest: sha,
  publicationEvidenceDigest: sha,
  testRevision: executionBindingSchema.shape.testRevision,
  runtimeRevision: executionBindingSchema.shape.runtimeRevision,
}).strict();
export type DsaResolvedIdentityPolicy = z.infer<typeof dsaResolvedIdentityPolicySchema>;

export function dsaExecutionContext(rawInput: unknown): DsaExecutionContext {
  const input = dsaExecutionInputSchema.parse(rawInput);
  return dsaExecutionContextSchema.parse({
    problemRevision: input.problemRevision, hashFormat: input.hashFormat,
    publicArtifactHash: input.publicArtifactHash, interface: input.interface,
    language: input.language, mode: input.mode,
    ...(input.mode === "run" ? { publicExampleOrdinal: input.publicExampleOrdinal } : {}),
  });
}
function selectionBytes(selection: DsaExecutionContext): string {
  return JSON.stringify([
    selection.problemRevision, selection.hashFormat, selection.publicArtifactHash, selection.interface,
    selection.mode, selection.language, selection.mode === "run" ? selection.publicExampleOrdinal : null,
  ]);
}
function checkedPolicy(input: DsaExecutionInput, rawPolicy: unknown): DsaResolvedIdentityPolicy {
  const policy = dsaResolvedIdentityPolicySchema.parse(rawPolicy);
  if (selectionBytes(policy.selection) !== selectionBytes(dsaExecutionContext(input)))
    throw Error("DSA_POLICY_CONTEXT_MISMATCH");
  return policy;
}
/** Stable client intent; excludes server policy, publication pointer and time. Not authentication. */
export function dsaExecutionClientFingerprint(ownerUid: string, rawInput: unknown): string {
  ownerSchema.parse(ownerUid);
  const input = dsaExecutionInputSchema.parse(rawInput);
  return hash(JSON.stringify([
    "dsa-execution-v1", ownerUid, input.requestId, input.problemRevision, input.hashFormat,
    input.publicArtifactHash, input.interface, input.mode, input.language, hash(input.source),
    input.mode === "run" ? input.publicExampleOrdinal : null,
  ]));
}
export function dsaExecutionIdentity(ownerUid: string, rawInput: unknown, rawPolicy: unknown, now: number): ExecutionJob {
  ownerSchema.parse(ownerUid); instant.parse(now);
  const input = dsaExecutionInputSchema.parse(rawInput), policy = checkedPolicy(input, rawPolicy);
  const binding = executionBindingSchema.parse({ sourceHash: hash(input.source), problemRevision: input.problemRevision,
    testRevision: policy.testRevision, runtimeRevision: policy.runtimeRevision });
  const payloadHash = hash(JSON.stringify([
    "dsa-payload-v2", dsaExecutionClientFingerprint(ownerUid, input), policy.testRevision,
    policy.runtimeRevision, policy.registrationDigest, policy.publicationEvidenceDigest,
  ]));
  const quotaDay = new Date(now).toISOString().slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(quotaDay)) throw Error("INVALID_DSA_IDENTITY_TIME");
  return { ownerUid, requestId: input.requestId, payloadHash, binding, mode: input.mode, language: input.language,
    state: "PREPARED", revision: 0, quotaDay, createdAtMs: now, changedAtMs: now };
}

export const dsaPrivatePayloadSchema = z.object({
  schemaVersion: z.literal(2), ownerUid: ownerSchema, requestId: z.string().uuid(), clientFingerprint: sha,
  request: dsaExecutionInputSchema, resolved: dsaResolvedIdentityPolicySchema, createdAtMs: instant,
  finalization: z.object({ format: z.literal("v1"), liabilityGenerationHash: sha }).strict(),
}).strict().superRefine((payload, ctx) => {
  if (instant.safeParse(payload.createdAtMs).success &&
      !/^\d{4}-\d{2}-\d{2}$/.test(new Date(payload.createdAtMs).toISOString().slice(0, 10)))
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["createdAtMs"], message: "INVALID_DSA_IDENTITY_TIME" });
  // A dirty nested refinement must produce validation issues, never throw from a second parse.
  if (!ownerSchema.safeParse(payload.ownerUid).success ||
      !dsaExecutionInputSchema.safeParse(payload.request).success ||
      !dsaExecutionContextSchema.safeParse(payload.resolved.selection).success) return;
  if (payload.requestId !== payload.request.requestId ||
      payload.clientFingerprint !== dsaExecutionClientFingerprint(payload.ownerUid, payload.request) ||
      selectionBytes(payload.resolved.selection) !== selectionBytes(dsaExecutionContext(payload.request)))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_PAYLOAD_IDENTITY" });
});
export type DsaPrivatePayload = z.infer<typeof dsaPrivatePayloadSchema>;
function snapshotPayload(payload: DsaPrivatePayload): DsaPrivatePayload {
  Object.freeze(payload.request);
  Object.freeze(payload.resolved.selection); Object.freeze(payload.resolved);
  Object.freeze(payload.finalization); return Object.freeze(payload);
}
export function createDsaPrivatePayload(ownerUid: string, rawInput: unknown, rawPolicy: unknown,
  createdAtMs: number, liabilityGenerationHash: string): DsaPrivatePayload {
  const input = dsaExecutionInputSchema.parse(rawInput), policy = checkedPolicy(input, rawPolicy);
  return snapshotPayload(dsaPrivatePayloadSchema.parse({ schemaVersion: 2, ownerUid, requestId: input.requestId,
    clientFingerprint: dsaExecutionClientFingerprint(ownerUid, input), request: input, resolved: policy,
    createdAtMs, finalization: { format: "v1", liabilityGenerationHash } }));
}
/** Caller must first validate owning job/state/reservation; this verifies the immutable DSA sidecar coupling. */
export function checkedDsaPayload(raw: unknown, job: ExecutionJob): DsaPrivatePayload {
  const payload = dsaPrivatePayloadSchema.parse(raw);
  const identity = dsaExecutionIdentity(payload.ownerUid, payload.request, payload.resolved, payload.createdAtMs);
  if (job.ownerUid !== identity.ownerUid || job.requestId !== identity.requestId ||
      job.payloadHash !== identity.payloadHash || !sameBinding(job.binding, identity.binding) ||
      job.mode !== identity.mode || job.language !== identity.language ||
      job.createdAtMs !== identity.createdAtMs || job.quotaDay !== identity.quotaDay)
    throw Error("DSA_PAYLOAD_JOB_MISMATCH");
  return snapshotPayload(payload);
}
