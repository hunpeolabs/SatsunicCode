import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { executionBindingSchema, dsaExecutionContextSchema } from "../../../packages/contracts/src/execution";
import { sameBinding, type ExecutionJob } from "../../../packages/domain/src/execution-job";
import { currentBudgetAuthority, budgetMonthSchema, budgetDispatchId } from "./budget";
import { fixtureBankDigest, gradeCompletedJson, type CompletedCaseOutput } from "./json-grader";
import { JSON_COMPARISON_REVISION } from "../../../packages/domain/src/execution-comparison";
import { ATOMIC_COORDINATION_OWNER } from "./ownership";

const sha = z.string().regex(/^[a-f0-9]{64}$/);
const token = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const instant = z.number().int().min(1).max(8_640_000_000_000_000);
const revision = z.number().int().min(0).max(1_000_000_000);
const money = z.number().int().min(0).max(1_000_000_000_000);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const ref = z.string().regex(/^[a-zA-Z0-9_./:-]{1,256}$/);
const targetSchema = z.object({ workspace: z.literal("hunpeo97"), environment: z.literal("main"),
  app: token, productionProject: z.literal("satsuniccode") }).strict();
const versionsSchema = z.object({ observerHash: sha, clockHash: sha, schemaHash: sha }).strict();
export const qualifiedPolicySchema = z.object({
  format: z.literal("v1"), ownerUid: token, requestId: z.string().uuid(), payloadHash: sha,
  clientFingerprint: sha, binding: executionBindingSchema,
  language: z.enum(["javascript", "typescript", "python", "java"]),
  interface: z.enum(["json-solve-v1", "js-semantics-v1"]),
  suiteDigest: sha, comparison: token, comparisonRevision: token, graderRevision: token,
  imageId: token, entrypointHash: sha, harnessHash: sha, protocolHash: sha, resourceProfileHash: sha,
  preIoProfileHash: sha, target: targetSchema, native: versionsSchema.optional(),
  qualificationId: token, qualificationRevision: revision, policyRevision: sha,
  verifiedAtMs: instant, expiresAtMs: instant, worstCostMicroUsd: money.positive().max(80_000_000),
}).strict();
export type QualifiedDispatchPolicy = z.infer<typeof qualifiedPolicySchema>;
/** Deterministic metadata identity; this is NOT authentication or a provider signature. */
export function metadataHash(value: unknown): string {
  const canonical = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(canonical);
    if (v !== null && typeof v === "object") return Object.fromEntries(
      Object.keys(v).sort().map((key) => [key, canonical((v as Record<string, unknown>)[key])]),
    );
    return v;
  };
  return createHash("sha256").update(JSON.stringify(canonical(value))).digest("hex");
}
/** Qualification approves this fixed driver policy, not a particular learner source/request. */
export function qualifiedPolicyHash(raw: unknown) {
  const p = qualifiedPolicySchema.parse(raw);
  return metadataHash({ policyRevision: p.policyRevision, problemRevision: p.binding.problemRevision,
    testRevision: p.binding.testRevision, runtimeRevision: p.binding.runtimeRevision, language: p.language,
    interface: p.interface, suiteDigest: p.suiteDigest, comparison: p.comparison,
    comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision, imageId: p.imageId,
    entrypointHash: p.entrypointHash, harnessHash: p.harnessHash, protocolHash: p.protocolHash, resourceProfileHash: p.resourceProfileHash,
    preIoProfileHash: p.preIoProfileHash, worstCostMicroUsd: p.worstCostMicroUsd, target: p.target, ...(p.native ? { native: p.native } : {}) });
}
/** Inert v2 metadata only. Existing v1 attempt/claim/grading parsers deliberately reject this policy.
 * Admission needs the separately reviewed DSA publication/registration/qualification transaction coupling.
 */
export const qualifiedDsaPolicySchema = qualifiedPolicySchema.extend({
  format: z.literal("v2"),
  dsa: z.object({ selection: dsaExecutionContextSchema, registrationDigest: sha, publicationEvidenceDigest: sha }).strict(),
}).strict().superRefine((p, ctx) => {
  const selection = p.dsa.selection;
  if (p.binding.problemRevision !== selection.problemRevision || p.language !== selection.language ||
      p.interface !== selection.interface || p.expiresAtMs <= p.verifiedAtMs ||
      (p.interface === "json-solve-v1" ? p.native !== undefined || p.binding.testRevision !== "sha256-" + p.suiteDigest : p.native === undefined))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_POLICY_CONTEXT" });
});
export type QualifiedDsaPolicy = z.infer<typeof qualifiedDsaPolicySchema>;
/** A fixed DSA mode/ordinal policy identity, not a verifier, qualification or dispatch certificate. */
export function qualifiedDsaPolicyHash(raw: unknown): string {
  const parsed = qualifiedDsaPolicySchema.parse(raw);
  const { dsa, ...legacyFields } = parsed;
  return metadataHash({ format: "dsa-qualified-policy-v2", dsa,
    driverPolicyHash: qualifiedPolicyHash({ ...legacyFields, format: "v1" }) });
}
export const qualificationSchema = z.object({ format: z.literal("v1"), revision,
  status: z.enum(["QUALIFIED", "REVOKED"]), policyHash: sha, suiteDigest: sha,
  comparisonRevision: token, graderRevision: token, runtimeRevision: token, imageId: token,
  harnessHash: sha, protocolHash: sha, native: versionsSchema.optional(),
  dispatchFromMs: instant, dispatchUntilMs: instant }).strict();
export type Qualification = z.infer<typeof qualificationSchema>;
export const integritySchema = z.object({ format: z.literal("v1"), revision,
  mode: z.enum(["OPEN", "QUARANTINED"]) }).strict();
export const admissionSchema = z.object({ format: z.literal("v1"), revision, enabled: z.boolean(),
  overrunLatched: z.boolean(), firstOverrunIncidentRef: ref.optional() }).strict().superRefine((v, ctx) => {
  if (v.overrunLatched !== (v.firstOverrunIncidentRef !== undefined))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_OVERRUN_LATCH" });
});
const exposureSchema = z.object({ openCount: revision, heldMicroUsd: money }).strict().superRefine((v, ctx) => {
  if ((v.openCount === 0) !== (v.heldMicroUsd === 0))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_EXPOSURE" });
});
export const liabilitiesSchema = z.object({ format: z.literal("v1"), generationHash: sha, revision,
  openByOriginMonth: z.record(month, exposureSchema), allocationReviewRevision: revision,
}).strict().superRefine((v, ctx) => {
  if (Object.keys(v.openByOriginMonth).length > 24)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "LIABILITY_MONTH_LIMIT" });
});
export type Liabilities = z.infer<typeof liabilitiesSchema>;
export const liabilityAuthoritySchema = z.object({ format: z.literal("v1"), generationHash: sha,
  coveredBillingMonth: month, coverage: z.literal("COMPLETE"), externalUnknownResolved: z.boolean(),
  externalEvidenceHash: sha, clearedAllocationReviewRevision: revision, budgetAuthorityRevision: sha,
  periodExpenseEvidenceHash: sha, verifiedAtMs: instant, expiresAtMs: instant }).strict();
export function requireQualification(raw: unknown, policy: QualifiedDispatchPolicy, at: number, dispatch: boolean) {
  const q = qualificationSchema.parse(raw);
  instant.parse(at);
  if (dispatch && (policy.interface !== "json-solve-v1" || policy.native !== undefined))
    throw Error("UNQUALIFIED_INTERFACE");
  const exact = q.status === "QUALIFIED" && (dispatch ? q.revision === policy.qualificationRevision : q.revision >= policy.qualificationRevision) &&
    q.policyHash === qualifiedPolicyHash(policy) && q.suiteDigest === policy.suiteDigest &&
    q.comparisonRevision === policy.comparisonRevision && q.graderRevision === policy.graderRevision &&
    q.runtimeRevision === policy.binding.runtimeRevision && q.imageId === policy.imageId &&
    q.harnessHash === policy.harnessHash && q.protocolHash === policy.protocolHash &&
    metadataHash(q.native ?? null) === metadataHash(policy.native ?? null);
  if (!exact || q.dispatchFromMs >= q.dispatchUntilMs ||
      (dispatch && (at < q.dispatchFromMs || at >= q.dispatchUntilMs ||
        policy.verifiedAtMs > at || policy.expiresAtMs <= at || policy.expiresAtMs <= policy.verifiedAtMs)))
    throw Error("QUALIFICATION_UNAVAILABLE");
  return q;
}
export function requirePaidAdmission(raw: { authority: unknown; month: unknown; admission: unknown;
  liabilities: unknown; liabilityAuthority: unknown }, now: number, generation?: string) {
  instant.parse(now);
  const a = currentBudgetAuthority(raw.authority, now), m = budgetMonthSchema.parse(raw.month);
  const admission = admissionSchema.parse(raw.admission), l = liabilitiesSchema.parse(raw.liabilities);
  const coverage = liabilityAuthoritySchema.parse(raw.liabilityAuthority), current = new Date(now).toISOString().slice(0, 7);
  if (!admission.enabled || admission.overrunLatched) throw Error("ADMISSION_DISABLED");
  if (m.month !== current || l.generationHash !== coverage.generationHash ||
      (generation !== undefined && generation !== l.generationHash) ||
      coverage.coveredBillingMonth !== current || !coverage.externalUnknownResolved ||
      coverage.budgetAuthorityRevision !== a.revision ||
      coverage.clearedAllocationReviewRevision !== l.allocationReviewRevision ||
      coverage.verifiedAtMs > now || coverage.expiresAtMs <= now ||
      coverage.expiresAtMs <= coverage.verifiedAtMs || coverage.expiresAtMs - coverage.verifiedAtMs > 7_200_000)
    throw Error("GLOBAL_LIABILITY_AUTHORITY_UNAVAILABLE");
  for (const [origin, v] of Object.entries(l.openByOriginMonth))
    if (origin > current || (origin < current && (v.openCount !== 0 || v.heldMicroUsd !== 0)))
      throw Error("PRIOR_OR_FUTURE_LIABILITY");
  if ((l.openByOriginMonth[current]?.heldMicroUsd ?? 0) > m.heldMicroUsd)
    throw Error("UNACCOUNTED_OWNED_HOLD");
  const total = m.heldMicroUsd + m.spentMicroUsd + a.untrackedUsageMicroUsd;
  if (!Number.isSafeInteger(total) || total > Math.min(a.totalUsageLimitMicroUsd, a.netSpendLimitMicroUsd, a.ledgerLimitMicroUsd))
    throw Error("MONTHLY_BUDGET_EXCEEDED");
  return { authority: a, month: m, admission, liabilities: l };
}
/** Positive consistency check for an ALREADY sealed qualified reservation, never initial empty admission. */
export function requireKnownOwnedLiability(raw: unknown, generation: string,
  member: { originMonth: string; reservedMicroUsd: number }) {
  const l = liabilitiesSchema.parse(raw);
  month.parse(member.originMonth); money.positive().max(80_000_000).parse(member.reservedMicroUsd);
  const exposure = l.openByOriginMonth[member.originMonth];
  if (l.generationHash !== generation || !exposure || exposure.openCount < 1 || exposure.heldMicroUsd < member.reservedMicroUsd)
    throw Error("KNOWN_LIABILITY_MISSING");
  return l;
}
export function changeLiability(raw: unknown, generation: string, origin: string, amount: number, delta: 1 | -1, allocationReview = false) {
  const l = liabilitiesSchema.parse(raw); month.parse(origin); money.positive().parse(amount);
  if (l.generationHash !== generation) throw Error("LIABILITY_GENERATION_MISMATCH");
  const old = l.openByOriginMonth[origin] ?? { openCount: 0, heldMicroUsd: 0 };
  return liabilitiesSchema.parse({ ...l, revision: l.revision + 1,
    allocationReviewRevision: l.allocationReviewRevision + Number(allocationReview),
    openByOriginMonth: { ...l.openByOriginMonth, [origin]: {
      openCount: old.openCount + delta, heldMicroUsd: old.heldMicroUsd + delta * amount,
    } } });
}
export const attemptSchema = z.object({ format: z.literal("v1"), coordinationOwner: z.literal(ATOMIC_COORDINATION_OWNER),
  ownerUid: token, requestId: z.string().uuid(), dispatchId: sha, attemptId: z.string().uuid(), permitSecretHash: sha,
  policy: qualifiedPolicySchema, dispatchQualification: qualificationSchema, policyHash: sha, claimAuthorityHash: sha,
  originMonth: month, reservedMicroUsd: money.positive().max(80_000_000), liabilityGenerationHash: sha,
  claimedAtMs: instant, gateState: z.enum(["UNCONSUMED", "CONSUMED", "ABORTED_BEFORE_IO"]),
  gateRevision: revision, consumeStarted: z.boolean(), consumedAtMs: instant.optional(), localFenceHash: sha.optional(),
}).strict().superRefine((a, ctx) => {
  let originalAuthorization = true;
  try {
    requireQualification(a.dispatchQualification, a.policy, a.claimedAtMs, true);
    if (a.consumedAtMs !== undefined) requireQualification(a.dispatchQualification, a.policy, a.consumedAtMs, true);
  } catch { originalAuthorization = false; }
  if (!originalAuthorization || a.dispatchId !== budgetDispatchId(a) || a.originMonth !== new Date(a.claimedAtMs).toISOString().slice(0, 7) ||
      a.policy.ownerUid !== a.ownerUid || a.policy.requestId !== a.requestId ||
      a.policyHash !== qualifiedPolicyHash(a.policy) || a.reservedMicroUsd !== a.policy.worstCostMicroUsd ||
      (a.gateState === "CONSUMED") !== (a.consumedAtMs !== undefined) ||
      (a.gateState === "CONSUMED" && !a.consumeStarted) ||
      (a.gateState === "ABORTED_BEFORE_IO" && a.consumeStarted) ||
      (a.gateState === "ABORTED_BEFORE_IO") !== (a.localFenceHash !== undefined) ||
      (a.gateState === "UNCONSUMED" ? a.gateRevision !== 0 : a.gateRevision !== 1) ||
      (a.consumedAtMs !== undefined && a.consumedAtMs < a.claimedAtMs))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_ATTEMPT" });
});
export const localFenceSchema = z.object({ format: z.literal("v1"), origin: z.literal("LOCAL_FENCED_NONCREATION"),
  coordinationOwner: z.literal(ATOMIC_COORDINATION_OWNER), ownerUid: token, requestId: z.string().uuid(),
  attemptId: z.string().uuid(), dispatchId: sha, permitSecretHash: sha, preIoProfileHash: sha,
  sourceHash: sha, policyHash: sha, target: targetSchema,
  reason: z.enum(["PERMIT_LOST", "LOCAL_AUTHORITY_DENIED", "LOCAL_PREPARATION_FAILED"]),
  originalMonth: month, fencedAtMs: instant, knownZero: z.boolean() }).strict();
export type DispatchAttempt = z.infer<typeof attemptSchema>;
export const evidenceSchema = z.object({ verifier: token, verifiedAtMs: instant, evidenceHash: sha, evidenceRef: ref }).strict();
const association = { attemptId: z.string().uuid(), dispatchId: sha, target: targetSchema, imageId: token };
export const receiptSchema = z.object({ format: z.literal("v1"), ...association,
  providerId: z.string().regex(/^sb-[a-zA-Z0-9_-]{8,100}$/), responseIdentityHash: sha,
  // These are provider-observed association fields. Source/suite are derived only from the sealed attempt.
  evidence: evidenceSchema }).strict();
export type VerifiedProviderReceipt = z.infer<typeof receiptSchema>;
const outcomeCommon = { format: z.literal("v1"), ...association, providerId: receiptSchema.shape.providerId,
  harnessHash: sha, protocolHash: sha, evidence: evidenceSchema };
export const outcomeSchema = z.discriminatedUnion("kind", [
  z.object({ ...outcomeCommon, kind: z.literal("COMPLETE_CASE_BUNDLE"), artifactRef: ref,
    byteDigest: sha, diagnosticDigest: sha, diagnosticByteLength: z.number().int().min(0).max(4096), rawByteLength: z.number().int().min(0).max(65536), caseCount: z.number().int().min(1).max(256) }).strict(),
  z.object({ ...outcomeCommon, kind: z.literal("AUTHENTICATED_PHASE_FAILURE"),
    origin: z.enum(["PROVIDER_EXECUTION", "PROVIDER_FINAL_NONCREATION"]),
    providerId: receiptSchema.shape.providerId.optional(), noncreationCostHash: sha.optional(),
    phase: z.enum(["COMPILE", "EXECUTE", "SUPERVISE"]),
    category: z.enum(["COMPILE_ERROR", "RUNTIME_ERROR", "TIME_LIMIT", "MEMORY_LIMIT", "INFRASTRUCTURE"]),
    terminalProofHash: sha }).strict(),
]).superRefine((v, ctx) => {
  if (v.kind !== "AUTHENTICATED_PHASE_FAILURE") return;
  const valid = v.origin === "PROVIDER_EXECUTION" ? v.providerId !== undefined && v.noncreationCostHash === undefined :
    v.providerId === undefined && v.noncreationCostHash !== undefined && v.category === "INFRASTRUCTURE" && v.phase === "SUPERVISE";
  if (!valid) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_FAILURE_ORIGIN" });
});
export type VerifiedExecutionOutcome = z.infer<typeof outcomeSchema>;
export const costSchema = z.object({ format: z.literal("v1"), origin: z.literal("PROVIDER_FINAL"),
  ...association, providerId: receiptSchema.shape.providerId.optional(), originalMonth: month,
  kind: z.enum(["CREATED_FINAL", "NOT_CREATED_FINAL"]), actualGrossMicroUsd: money, currency: z.literal("USD"),
  finality: z.literal("AUTHORITATIVE_FINAL"), allocationPeriods: z.array(month).min(1).max(24),
  allocationEvidenceHash: sha, evidence: evidenceSchema }).strict().superRefine((v, ctx) => {
  if ((v.kind === "CREATED_FINAL") !== (v.providerId !== undefined) || new Set(v.allocationPeriods).size !== v.allocationPeriods.length)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_FINAL_COST" });
});
export type VerifiedFinalCost = z.infer<typeof costSchema>;
export const certificateSchema = z.object({ format: z.literal("v1"), attemptId: z.string().uuid(), dispatchId: sha,
  sourceHash: sha, suiteDigest: sha, policyHash: sha, qualificationId: token, qualificationRevision: revision,
  integrityRevision: revision, qualificationHash: sha, dispatchAuthorizedAtMs: instant, outcomeHash: sha,
  runtimeRevision: token, imageId: token, comparisonRevision: token, graderRevision: token,
  entrypointHash: sha, harnessHash: sha, protocolHash: sha, native: versionsSchema.optional(),
  result: z.discriminatedUnion("kind", [z.object({ kind: z.literal("EVALUATED"), verdict: z.enum([
    "ACCEPTED", "WRONG_ANSWER", "COMPILE_ERROR", "RUNTIME_ERROR", "TIME_LIMIT", "MEMORY_LIMIT",
  ]) }).strict(), z.object({ kind: z.literal("FAILED_INFRA") }).strict()]),
}).strict();
export type ResultCertificate = z.infer<typeof certificateSchema>;
export function assertAssociation(p: { attemptId: string; dispatchId: string; target: unknown; imageId: string }, a: DispatchAttempt) {
  if (p.attemptId !== a.attemptId || p.dispatchId !== a.dispatchId || p.imageId !== a.policy.imageId ||
      metadataHash(p.target) !== metadataHash(a.policy.target)) throw Error("PROOF_ASSOCIATION_MISMATCH");
}
export function requireResultIntegrity(c: ResultCertificate, a: DispatchAttempt, rawIntegrity: unknown, rawQualification: unknown) {
  const i = integritySchema.parse(rawIntegrity), q = requireQualification(rawQualification, a.policy, c.dispatchAuthorizedAtMs, false);
  if (i.mode !== "OPEN" || i.revision !== c.integrityRevision || c.policyHash !== a.policyHash ||
      c.qualificationRevision !== q.revision || c.qualificationHash !== metadataHash(q) || c.qualificationId !== a.policy.qualificationId ||
      c.dispatchAuthorizedAtMs < a.dispatchQualification.dispatchFromMs ||
      c.dispatchAuthorizedAtMs >= a.dispatchQualification.dispatchUntilMs)
    throw Error("RESULT_INTEGRITY_QUARANTINED");
}
export type VerifiedOutcomeArtifact = { metadata: VerifiedExecutionOutcome; outputs?: readonly CompletedCaseOutput[] };
/** Trusted non-HTTP adapters authenticate original evidence, including durable readback. Never learner JSON. */
export interface ExecutionProofVerifier {
  receipt(raw: unknown, attempt: DispatchAttempt): Promise<VerifiedProviderReceipt>;
  outcome(raw: unknown, attempt: DispatchAttempt): Promise<VerifiedOutcomeArtifact>;
  finalCost(raw: unknown, attempt: DispatchAttempt): Promise<VerifiedFinalCost>;
}
const unavailable = async (): Promise<never> => { throw Error("PROOF_VERIFIER_UNAVAILABLE"); };
const unavailableVerifier: ExecutionProofVerifier = { receipt: unavailable, outcome: unavailable, finalCost: unavailable };
declare const proofBrand: unique symbol;
export type ProofHandle = { readonly [proofBrand]: true };
type ProofValue = { kind: "RECEIPT"; data: VerifiedProviderReceipt } |
  { kind: "OUTCOME"; data: VerifiedExecutionOutcome; outputs?: readonly CompletedCaseOutput[] } |
  { kind: "COST"; data: VerifiedFinalCost } | { kind: "CERTIFICATE"; data: ResultCertificate };
/** Process-local provenance only. Durable recovery reauthenticates via the same trusted verifier port. */
export class ProofAuthority {
  private handles = new WeakMap<object, ProofValue>();
  constructor(private readonly verifier: ExecutionProofVerifier = unavailableVerifier) {}
  private issue(value: ProofValue): ProofHandle {
    const handle = Object.freeze(Object.create(null)) as ProofHandle;
    this.handles.set(handle, value); return handle;
  }
  read(handle: ProofHandle): ProofValue {
    const value = this.handles.get(handle);
    if (!value) throw Error("UNAUTHENTICATED_PROOF_HANDLE");
    // Return a metadata snapshot: no mutable object exposed can rewrite the authenticated handle.
    return value.kind === "OUTCOME" ? { kind: value.kind, data: outcomeSchema.parse(value.data),
      ...(value.outputs ? { outputs: value.outputs.map((o) => ({ ...o, stdout: Uint8Array.from(o.stdout) })) } : {}) } :
      value.kind === "RECEIPT" ? { kind: value.kind, data: receiptSchema.parse(value.data) } :
      value.kind === "COST" ? { kind: value.kind, data: costSchema.parse(value.data) } :
      { kind: value.kind, data: certificateSchema.parse(value.data) };
  }
  async verifyReceipt(raw: unknown, attempt: DispatchAttempt) {
    const pinned = attemptSchema.parse(attempt);
    const data = receiptSchema.parse(await this.verifier.receipt(raw, attemptSchema.parse(pinned)));
    assertAssociation(data, pinned); return this.issue({ kind: "RECEIPT", data });
  }
  async verifyOutcome(raw: unknown, attempt: DispatchAttempt) {
    const pinned = attemptSchema.parse(attempt);
    const artifact = await this.verifier.outcome(raw, attemptSchema.parse(pinned));
    const data = outcomeSchema.parse(artifact.metadata); assertAssociation(data, pinned);
    if (data.harnessHash !== pinned.policy.harnessHash || data.protocolHash !== pinned.policy.protocolHash)
      throw Error("OUTCOME_DRIVER_MISMATCH");
    if (data.kind === "AUTHENTICATED_PHASE_FAILURE") {
      if (data.origin !== "PROVIDER_EXECUTION" || artifact.outputs !== undefined || (data.category === "COMPILE_ERROR" && data.phase !== "COMPILE"))
        throw Error("INVALID_PHASE_PROOF");
      return this.issue({ kind: "OUTCOME", data });
    }
    if (!artifact.outputs || artifact.outputs.length !== data.caseCount) throw Error("INCOMPLETE_CASE_BUNDLE");
    let bytes = 0;
    const outputs = artifact.outputs.map((o) => {
      if (!(o.stdout instanceof Uint8Array) || (bytes += o.stdout.byteLength) > 65536 ||
          !/^case-\d{4}$/.test(o.caseId) || !Number.isInteger(o.exitCode) || o.exitCode < 0 || o.exitCode > 255)
        throw Error("INVALID_CASE_BUNDLE");
      return { caseId: o.caseId, exitCode: o.exitCode, stdout: Uint8Array.from(o.stdout) };
    });
    const byteDigest = metadataHash({ cases: outputs.map((o) => [o.caseId, o.exitCode,
      createHash("sha256").update(o.stdout).digest("hex")]), diagnosticDigest: data.diagnosticDigest,
      diagnosticByteLength: data.diagnosticByteLength });
    if (bytes + data.diagnosticByteLength !== data.rawByteLength || byteDigest !== data.byteDigest) throw Error("BUNDLE_DIGEST_MISMATCH");
    return this.issue({ kind: "OUTCOME", data, outputs });
  }
  async verifyFinalCost(raw: unknown, attempt: DispatchAttempt) {
    const pinned = attemptSchema.parse(attempt);
    const data = costSchema.parse(await this.verifier.finalCost(raw, attemptSchema.parse(pinned)));
    assertAssociation(data, pinned);
    if (data.originalMonth !== pinned.originMonth) throw Error("WRONG_COST_ORIGIN");
    return this.issue({ kind: "COST", data });
  }
  /** The only issuer of no-provider-ID outcomes: an authenticated authoritative NOT_CREATED_FINAL proof. */
  noncreationOutcome(handle: ProofHandle, rawAttempt: DispatchAttempt): ProofHandle {
    const a = attemptSchema.parse(rawAttempt), proof = this.read(handle);
    if (proof.kind !== "COST" || proof.data.kind !== "NOT_CREATED_FINAL") throw Error("FINAL_NONCREATION_REQUIRED");
    assertAssociation(proof.data, a);
    if (proof.data.originalMonth !== a.originMonth) throw Error("WRONG_COST_ORIGIN");
    const costHash = metadataHash({ kind: "COST", data: proof.data });
    return this.issue({ kind: "OUTCOME", data: outcomeSchema.parse({ format: "v1", kind: "AUTHENTICATED_PHASE_FAILURE",
      origin: "PROVIDER_FINAL_NONCREATION", attemptId: a.attemptId, dispatchId: a.dispatchId, target: a.policy.target,
      imageId: a.policy.imageId, harnessHash: a.policy.harnessHash, protocolHash: a.policy.protocolHash,
      phase: "SUPERVISE", category: "INFRASTRUCTURE", noncreationCostHash: costHash,
      terminalProofHash: costHash, evidence: proof.data.evidence }) });
  }
  grade(handle: ProofHandle, job: ExecutionJob, attempt: DispatchAttempt, integrity: unknown, qualification: unknown, bank: unknown): ProofHandle {
    attempt = attemptSchema.parse(attempt);
    const proof = this.read(handle);
    if (proof.kind !== "OUTCOME" || attempt.gateState !== "CONSUMED") throw Error("INVALID_GRADING_PROOF");
    assertAssociation(proof.data, attempt);
    const i = integritySchema.parse(integrity), p = attempt.policy;
    const currentQualification = requireQualification(qualification, p, attempt.consumedAtMs!, false);
    if (i.mode !== "OPEN" || !sameBinding(job.binding, p.binding) || job.payloadHash !== p.payloadHash ||
        job.ownerUid !== p.ownerUid || job.requestId !== p.requestId || p.interface !== "json-solve-v1" || p.native)
      throw Error("UNQUALIFIED_GRADING");
    let result: ResultCertificate["result"];
    if (proof.data.kind === "COMPLETE_CASE_BUNDLE") {
      if (fixtureBankDigest(bank) !== p.suiteDigest) throw Error("INVALID_SUITE");
      const bankPolicy = z.object({ comparison: z.string().default("exact-json-v1"),
        comparisonRevision: z.string().default(JSON_COMPARISON_REVISION) }).passthrough().parse(bank);
      if (bankPolicy.comparison !== p.comparison || bankPolicy.comparisonRevision !== p.comparisonRevision)
        throw Error("INVALID_COMPARISON_POLICY");
      const graded = gradeCompletedJson(job, attempt.dispatchId, {
        qualifiedSuiteDigests: [p.suiteDigest], qualifiedRuntimeImages: { [p.binding.runtimeRevision]: p.imageId },
      }, bank, { dispatchId: attempt.dispatchId, providerReceiptId: proof.data.providerId,
        imageId: p.imageId, binding: job.binding, state: "COMPLETED" }, [...proof.outputs!]);
      if (graded.kind !== "GRADED") throw Error("GRADING_REJECTED");
      result = { kind: "EVALUATED", verdict: graded.evaluation.verdict };
    } else result = proof.data.category === "INFRASTRUCTURE" ? { kind: "FAILED_INFRA" } :
      { kind: "EVALUATED", verdict: proof.data.category };
    const certificate = certificateSchema.parse({ format: "v1", attemptId: attempt.attemptId, dispatchId: attempt.dispatchId,
      sourceHash: p.binding.sourceHash, suiteDigest: p.suiteDigest, policyHash: attempt.policyHash,
      qualificationId: p.qualificationId, qualificationRevision: currentQualification.revision,
      qualificationHash: metadataHash(currentQualification), integrityRevision: i.revision,
      dispatchAuthorizedAtMs: attempt.consumedAtMs, outcomeHash: metadataHash({ kind: "OUTCOME", data: proof.data }), runtimeRevision: p.binding.runtimeRevision,
      imageId: p.imageId, comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision,
      entrypointHash: p.entrypointHash, harnessHash: p.harnessHash, protocolHash: p.protocolHash, result });
    return this.issue({ kind: "CERTIFICATE", data: certificate });
  }
}
