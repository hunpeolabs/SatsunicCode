import { z } from "zod/v3";
// No result, provider ID, owner or trusted test policy is accepted from a learner.
export const executionJobQuerySchema = z
  .object({ requestId: z.string().uuid() })
  .strict();
export const executionCancelSchema = executionJobQuerySchema;
export const executionBindingSchema = z
  .object({
    sourceHash: z.string().regex(/^[a-f0-9]{64}$/),
    problemRevision: z.string().regex(/^[a-z0-9-]{1,80}$/),
    testRevision: z.string().regex(/^[a-zA-Z0-9-]{1,100}$/),
    runtimeRevision: z.string().regex(/^[a-zA-Z0-9-]{1,100}$/),
  })
  .strict();
export type ExecutionBinding = z.infer<typeof executionBindingSchema>;

// Browser-safe wire contracts only. These schemas grant no publication or execution authority.
export const DSA_EXECUTION_PROTOCOL = "dsa-execution-v1" as const;
export const DSA_PUBLIC_HASH_FORMAT = "dsa-public-artifact-v1" as const;
export const DSA_EXECUTION_SOURCE_BYTES = 100_000;
export const DSA_CAPABILITIES_TTL_MS = 30_000;
const dsaHash = z.string().regex(/^[a-f0-9]{64}$/);
const dsaInstant = z.number().int().min(1).max(8_640_000_000_000_000);
const dsaRevision = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
const dsaInterface = z.enum(["json-solve-v1", "js-semantics-v1"]);
const dsaLanguage = z.enum(["javascript", "typescript", "python", "java"]);
const dsaOrdinal = z.number().int().min(0).max(9);
const dsaPublicFields = {
  problemRevision: z.string().regex(/^[a-z0-9-]{1,80}$/),
  hashFormat: z.literal(DSA_PUBLIC_HASH_FORMAT),
  publicArtifactHash: dsaHash,
  interface: dsaInterface,
};
const dsaSelectionFields = { ...dsaPublicFields, language: dsaLanguage };

/** Exact UTF-8 byte accounting without Node dependencies or lossy surrogate replacement. */
function validDsaSource(value: string): boolean {
  if (!value.length || value.length > DSA_EXECUTION_SOURCE_BYTES) return false;
  let bytes = 0;
  for (let i = 0; i < value.length; i++) {
    const unit = value.charCodeAt(i);
    if (unit >= 0xd800 && unit <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return false;
      i++; bytes += 4;
    } else if (unit >= 0xdc00 && unit <= 0xdfff) return false;
    else bytes += unit <= 0x7f ? 1 : unit <= 0x7ff ? 2 : 3;
    if (bytes > DSA_EXECUTION_SOURCE_BYTES) return false;
  }
  return true;
}
export const dsaSourceSchema = z.string().min(1).max(DSA_EXECUTION_SOURCE_BYTES)
  .refine(validDsaSource, "INVALID_DSA_SOURCE_BYTES");
function nativeLanguage(value: { interface: string; language: string }, ctx: z.RefinementCtx): void {
  if (value.interface === "js-semantics-v1" &&
      value.language !== "javascript" && value.language !== "typescript")
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["language"], message: "UNSUPPORTED_DSA_LANGUAGE" });
}
export const dsaPublicIdentitySchema = z.object(dsaPublicFields).strict();
export const dsaExecutionContextSchema = z.discriminatedUnion("mode", [
  z.object({ ...dsaSelectionFields, mode: z.literal("run"), publicExampleOrdinal: dsaOrdinal }).strict(),
  z.object({ ...dsaSelectionFields, mode: z.literal("submit") }).strict(),
]).superRefine(nativeLanguage);
export const dsaExecutionInputSchema = z.discriminatedUnion("mode", [
  z.object({ schemaVersion: z.literal(DSA_EXECUTION_PROTOCOL), ...dsaSelectionFields,
    source: dsaSourceSchema, requestId: z.string().uuid(), mode: z.literal("run"),
    publicExampleOrdinal: dsaOrdinal }).strict(),
  z.object({ schemaVersion: z.literal(DSA_EXECUTION_PROTOCOL), ...dsaSelectionFields,
    source: dsaSourceSchema, requestId: z.string().uuid(), mode: z.literal("submit") }).strict(),
]).superRefine(nativeLanguage);
export type DsaPublicIdentity = z.infer<typeof dsaPublicIdentitySchema>;
export type DsaExecutionContext = z.infer<typeof dsaExecutionContextSchema>;
export type DsaExecutionInput = z.infer<typeof dsaExecutionInputSchema>;

/** The count must come from the exact verified artifact/fixture registration, never a request. */
export function assertDsaPublicExampleOrdinal(
  selection: { interface: DsaPublicIdentity["interface"]; publicExampleOrdinal: number },
  registeredExampleCount: number,
): void {
  if (!dsaInterface.safeParse(selection.interface).success ||
      !dsaOrdinal.safeParse(selection.publicExampleOrdinal).success ||
      !Number.isInteger(registeredExampleCount) || registeredExampleCount < 3 || registeredExampleCount > 10 ||
      selection.publicExampleOrdinal >= registeredExampleCount)
    throw Error("INVALID_PUBLIC_EXAMPLE_ORDINAL");
}
export const dsaCapabilitiesInputSchema = z.object({
  schemaVersion: z.literal(DSA_EXECUTION_PROTOCOL), ...dsaSelectionFields, publicExampleOrdinal: dsaOrdinal,
}).strict().superRefine(nativeLanguage);
export const dsaModeAvailabilitySchema = z.discriminatedUnion("available", [
  z.object({ available: z.literal(true), policyRevision: dsaHash }).strict(),
  z.object({ available: z.literal(false), reason: z.enum([
    "UNSUPPORTED_BINDING", "NOT_PUBLISHED", "RUNNER_NOT_QUALIFIED", "PUBLIC_RUN_FIXTURE_UNAVAILABLE",
    "ADMISSION_CLOSED", "TEMPORARILY_UNAVAILABLE",
  ]) }).strict(),
]);
export const dsaCapabilitiesResultSchema = z.object({
  schemaVersion: z.literal("dsa-execution-capabilities-v1"), ...dsaSelectionFields,
  publicExampleOrdinal: dsaOrdinal, run: dsaModeAvailabilitySchema, submit: dsaModeAvailabilitySchema,
  checkedAtMs: dsaInstant, expiresAtMs: dsaInstant,
}).strict().superRefine((value, ctx) => {
  nativeLanguage(value, ctx);
  if (value.expiresAtMs <= value.checkedAtMs || value.expiresAtMs - value.checkedAtMs > DSA_CAPABILITIES_TTL_MS)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_CAPABILITY_EXPIRY" });
});
export type DsaCapabilitiesInput = z.infer<typeof dsaCapabilitiesInputSchema>;
export type DsaModeAvailability = z.infer<typeof dsaModeAvailabilitySchema>;
export type DsaCapabilitiesResult = z.infer<typeof dsaCapabilitiesResultSchema>;

const dsaResult = z.object({ kind: z.literal("TRUSTED_EVALUATION"), verdict: z.enum([
  "ACCEPTED", "WRONG_ANSWER", "COMPILE_ERROR", "RUNTIME_ERROR", "TIME_LIMIT", "MEMORY_LIMIT",
]) }).strict();
const dsaJobFields = {
  ...dsaSelectionFields, requestId: z.string().uuid(), sourceHash: dsaHash,
  state: z.enum(["PREPARED", "DISPATCHING", "UNKNOWN", "QUEUED", "RUNNING", "EVALUATED", "FAILED_INFRA", "CANCELLED"]),
  revision: dsaRevision, createdAtMs: dsaInstant, changedAtMs: dsaInstant, result: dsaResult.optional(),
};
export const dsaExecutionJobSnapshotSchema = z.discriminatedUnion("mode", [
  z.object({ ...dsaJobFields, mode: z.literal("run"), publicExampleOrdinal: dsaOrdinal }).strict(),
  z.object({ ...dsaJobFields, mode: z.literal("submit") }).strict(),
]).superRefine((job, ctx) => {
  nativeLanguage(job, ctx);
  if (job.changedAtMs < job.createdAtMs ||
      (job.state === "PREPARED" ? job.revision !== 0 : job.revision < 1) ||
      (job.state === "EVALUATED") !== (job.result !== undefined))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_JOB_STATE" });
});
export const dsaExecutionJobResultSchema = z.discriminatedUnion("kind", [
  z.object({ schemaVersion: z.literal("dsa-execution-job-v1"), kind: z.literal("FOUND"),
    job: dsaExecutionJobSnapshotSchema }).strict(),
  z.object({ schemaVersion: z.literal("dsa-execution-job-v1"), kind: z.literal("NOT_FOUND"),
    requestId: z.string().uuid() }).strict(),
]);
export const dsaExecutionCancelResultSchema = z.discriminatedUnion("kind", [
  z.object({ schemaVersion: z.literal("dsa-execution-cancel-v1"), kind: z.literal("CANCELLED"),
    job: dsaExecutionJobSnapshotSchema }).strict(),
  z.object({ schemaVersion: z.literal("dsa-execution-cancel-v1"), kind: z.literal("NOT_CANCELLABLE"),
    job: dsaExecutionJobSnapshotSchema }).strict(),
  z.object({ schemaVersion: z.literal("dsa-execution-cancel-v1"), kind: z.literal("NOT_FOUND"),
    requestId: z.string().uuid() }).strict(),
]).superRefine((value, ctx) => {
  if (value.kind === "NOT_FOUND") return;
  if (value.kind === "CANCELLED" ? value.job.state !== "CANCELLED" :
      value.job.state === "CANCELLED" || value.job.state === "PREPARED")
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_CANCEL_STATE" });
});
export type DsaExecutionJobSnapshot = z.infer<typeof dsaExecutionJobSnapshotSchema>;
export type DsaExecutionJobResult = z.infer<typeof dsaExecutionJobResultSchema>;
export type DsaExecutionCancelResult = z.infer<typeof dsaExecutionCancelResultSchema>;
