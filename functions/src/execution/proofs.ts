import { createHash } from "node:crypto";
import { z } from "zod/v3";
import { executionBindingSchema, dsaExecutionContextSchema } from "../../../packages/contracts/src/execution";
import { sameBinding, type ExecutionJob } from "../../../packages/domain/src/execution-job";
import { currentBudgetAuthority, budgetMonthSchema, budgetDispatchId } from "./budget";
import { fixtureBankDigest, gradeCompletedJson, type CompletedCaseOutput } from "./json-grader";
import { JSON_COMPARISON_REVISION } from "../../../packages/domain/src/execution-comparison";
import {NATIVE_COMPARISON_REVISION,NATIVE_GRADER_REVISION,nativeBankDigest,parseNativeBank,assertNativeBankSelection,compareNativeCases} from './native-grader';
import { vercelTargetSchema,vercelProviderScopeHash } from "./vercel-identity";
import { ATOMIC_COORDINATION_OWNER } from "./ownership";

const sha = z.string().regex(/^[a-f0-9]{64}$/);
const token = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const instant = z.number().int().min(1).max(8_640_000_000_000_000);
const revision = z.number().int().min(0).max(1_000_000_000);
const money = z.number().int().min(0).max(1_000_000_000_000);
const month = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const ref = z.string().regex(/^[a-zA-Z0-9_./:-]{1,256}$/);
const historicalTargetSchema = z.object({ workspace: z.literal("hunpeo97"), environment: z.literal("main"),
  app: token, productionProject: z.literal("satsuniccode") }).strict();
const targetSchema=z.union([historicalTargetSchema,vercelTargetSchema]);
const vercelPolicyBindingSchema=z.object({sdkVersion:z.literal("3.8.0"),providerScopeHash:sha,profileHash:sha,
  startProtocolHash:sha,memoryEnforcementRevision:sha,imageReference:z.string().max(512).regex(/^[a-zA-Z0-9][a-zA-Z0-9_./:-]*@sha256:[a-f0-9]{64}$/)}).strict();
function validProviderPolicy(p:{target:z.infer<typeof targetSchema>;imageId:string;vercel?:z.infer<typeof vercelPolicyBindingSchema>}){
  if("provider" in p.target)return !!p.vercel&&p.vercel.providerScopeHash===vercelProviderScopeHash(p.target)&&
    p.vercel.imageReference.endsWith("@sha256:"+p.imageId);
  return p.vercel===undefined;
}
const versionsSchema = z.object({ observerHash: sha, clockHash: sha, schemaHash: sha }).strict();
export const qualifiedPolicySchema = z.object({
  format: z.literal("v1"), ownerUid: token, requestId: z.string().uuid(), payloadHash: sha,
  clientFingerprint: sha, binding: executionBindingSchema,
  language: z.enum(["javascript", "typescript", "python", "java"]),
  interface: z.enum(["json-solve-v1", "js-semantics-v1"]),
  suiteDigest: sha, comparison: token, comparisonRevision: token, graderRevision: token,
  imageId: token, entrypointHash: sha, harnessHash: sha, protocolHash: sha, resourceProfileHash: sha,
  preIoProfileHash: sha, target: targetSchema, vercel:vercelPolicyBindingSchema.optional(), native: versionsSchema.optional(),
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
  if(!validProviderPolicy(p))throw Error("INVALID_PROVIDER_POLICY_BINDING");
  return metadataHash({ policyRevision: p.policyRevision, problemRevision: p.binding.problemRevision,
    testRevision: p.binding.testRevision, runtimeRevision: p.binding.runtimeRevision, language: p.language,
    interface: p.interface, suiteDigest: p.suiteDigest, comparison: p.comparison,
    comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision, imageId: p.imageId,
    entrypointHash: p.entrypointHash, harnessHash: p.harnessHash, protocolHash: p.protocolHash, resourceProfileHash: p.resourceProfileHash,
    preIoProfileHash: p.preIoProfileHash, worstCostMicroUsd: p.worstCostMicroUsd, target: p.target, ...(p.native ? { native: p.native } : {}), ...(p.vercel?{vercel:p.vercel}:{}) });
}
/** Inert v2 metadata only. Existing v1 attempt/claim/grading parsers deliberately reject this policy.
 * Admission needs the separately reviewed DSA publication/registration/qualification transaction coupling.
 */
export const qualifiedDsaPolicySchema = qualifiedPolicySchema.extend({
  format: z.literal("v2"),
  dsa: z.object({ selection: dsaExecutionContextSchema, registrationDigest: sha, publicationEvidenceDigest: sha }).strict(),
}).strict().superRefine((p, ctx) => {
  const selection = p.dsa.selection;
  if (!validProviderPolicy(p) || p.binding.problemRevision !== selection.problemRevision || p.language !== selection.language ||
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
export type DeepReadonly<T> = T extends readonly (infer U)[] ? readonly DeepReadonly<U>[] :
  T extends object ? { readonly [K in keyof T]: DeepReadonly<T[K]> } : T;
export const dsaFixedPolicySchema = qualifiedPolicySchema.omit({ ownerUid: true, requestId: true,
  payloadHash: true, clientFingerprint: true, binding: true }).extend({ format: z.literal("v2"),
  binding: executionBindingSchema.omit({ sourceHash: true }),
  dsa: qualifiedDsaPolicySchema.innerType().shape.dsa,
}).strict().superRefine((p, ctx) => {
  const selection = p.dsa.selection;
  if (!validProviderPolicy(p) || p.binding.problemRevision !== selection.problemRevision || p.language !== selection.language ||
      p.interface !== selection.interface || p.expiresAtMs <= p.verifiedAtMs ||
      (p.interface === "json-solve-v1" ? p.native !== undefined || p.binding.testRevision !== "sha256-" + p.suiteDigest : p.native === undefined))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_FIXED_POLICY" });
});
export type DsaFixedPolicy = DeepReadonly<z.infer<typeof dsaFixedPolicySchema>>;
export function qualifiedDsaFixedPolicyHash(raw: unknown): string {
  const p = dsaFixedPolicySchema.parse(raw);
  const driverPolicyHash = metadataHash({ policyRevision: p.policyRevision, problemRevision: p.binding.problemRevision,
    testRevision: p.binding.testRevision, runtimeRevision: p.binding.runtimeRevision, language: p.language,
    interface: p.interface, suiteDigest: p.suiteDigest, comparison: p.comparison,
    comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision, imageId: p.imageId,
    entrypointHash: p.entrypointHash, harnessHash: p.harnessHash, protocolHash: p.protocolHash, resourceProfileHash: p.resourceProfileHash,
    preIoProfileHash: p.preIoProfileHash, worstCostMicroUsd: p.worstCostMicroUsd, target: p.target, ...(p.native ? { native: p.native } : {}), ...(p.vercel?{vercel:p.vercel}:{}) });
  return metadataHash({ format: "dsa-qualified-policy-v2", dsa: p.dsa, driverPolicyHash });
}
export function fixedDsaPolicy(raw: QualifiedDsaPolicy): DsaFixedPolicy {
  const { ownerUid: _owner, requestId: _request, payloadHash: _payload, clientFingerprint: _client, binding, ...rest } = raw;
  const { sourceHash: _source, ...fixedBinding } = binding;
  return dsaFixedPolicySchema.parse({ ...rest, binding: fixedBinding });
}
export const qualificationSchema = z.object({ format: z.literal("v1"), revision,
  status: z.enum(["QUALIFIED", "REVOKED"]), policyHash: sha, suiteDigest: sha,
  comparisonRevision: token, graderRevision: token, runtimeRevision: token, imageId: token,
  harnessHash: sha, protocolHash: sha, native: versionsSchema.optional(),vercel:vercelPolicyBindingSchema.optional(),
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
  // Binds a reviewed complete conservative reserve without claiming final settlement.
  externalReservationEvidenceHash: sha.optional(),
  externalEvidenceHash: sha, clearedAllocationReviewRevision: revision, budgetAuthorityRevision: sha,
  periodExpenseEvidenceHash: sha, verifiedAtMs: instant, expiresAtMs: instant }).strict();
export function requireQualification(raw: unknown, policy: QualifiedDispatchPolicy, at: number, dispatch: boolean) {
  return requirePolicyQualification(raw,policy,at,dispatch,false);
}
export function supportedDsaRunnerPolicy(p:QualifiedDispatchPolicy|QualifiedDsaPolicy|DsaFixedPolicy){
  return p.interface==='json-solve-v1'?p.native===undefined:
    !!p.native&&(p.language==='javascript'||p.language==='typescript')&&p.comparison==='native-trace-v1'&&
    p.comparisonRevision===NATIVE_COMPARISON_REVISION&&p.graderRevision===NATIVE_GRADER_REVISION&&
    p.binding.testRevision==='sha256-'+p.suiteDigest;
}
function requirePolicyQualification(raw:unknown,policy:QualifiedDispatchPolicy,at:number,dispatch:boolean,allowDsaNative:boolean){
  const q = qualificationSchema.parse(raw);
  instant.parse(at);
  if (dispatch && (allowDsaNative?!supportedDsaRunnerPolicy(policy):(policy.interface !== "json-solve-v1" || policy.native !== undefined)))
    throw Error("UNQUALIFIED_INTERFACE");
  const exact = q.status === "QUALIFIED" && (dispatch ? q.revision === policy.qualificationRevision : q.revision >= policy.qualificationRevision) &&
    q.policyHash === qualifiedPolicyHash(policy) && q.suiteDigest === policy.suiteDigest &&
    q.comparisonRevision === policy.comparisonRevision && q.graderRevision === policy.graderRevision &&
    q.runtimeRevision === policy.binding.runtimeRevision && q.imageId === policy.imageId &&
    q.harnessHash === policy.harnessHash && q.protocolHash === policy.protocolHash &&
    metadataHash(q.native ?? null) === metadataHash(policy.native ?? null) && metadataHash(q.vercel??null)===metadataHash(policy.vercel??null);
  if (!exact || q.dispatchFromMs >= q.dispatchUntilMs ||
      (dispatch && (at < q.dispatchFromMs || at >= q.dispatchUntilMs ||
        policy.verifiedAtMs > at || policy.expiresAtMs <= at || policy.expiresAtMs <= policy.verifiedAtMs)))
    throw Error("QUALIFICATION_UNAVAILABLE");
  return q;
}
export function requireDsaQualification(raw: unknown, policy: QualifiedDsaPolicy, at: number, dispatch: boolean) {
  const q = qualificationSchema.parse(raw), { dsa: _dsa, ...legacy } = qualifiedDsaPolicySchema.parse(policy);
  if (q.policyHash !== qualifiedDsaPolicyHash(policy)) throw Error("QUALIFICATION_UNAVAILABLE");
  requirePolicyQualification({ ...q, policyHash: qualifiedPolicyHash({ ...legacy, format: "v1" }) },
    { ...legacy, format: "v1" }, at, dispatch,true);
  return q;
}
export function requireFixedDsaQualification(raw: unknown, fixed: DsaFixedPolicy, at: number, dispatch: boolean) {
  const q = qualificationSchema.parse(raw), p = dsaFixedPolicySchema.parse(fixed);
  instant.parse(at);
  if (q.status !== "QUALIFIED" || (dispatch ? q.revision !== p.qualificationRevision : q.revision < p.qualificationRevision) ||
      q.policyHash !== qualifiedDsaFixedPolicyHash(p) || q.suiteDigest !== p.suiteDigest ||
      q.comparisonRevision !== p.comparisonRevision || q.graderRevision !== p.graderRevision ||
      q.runtimeRevision !== p.binding.runtimeRevision || q.imageId !== p.imageId || q.harnessHash !== p.harnessHash ||
      q.protocolHash !== p.protocolHash || metadataHash(q.vercel??null)!==metadataHash(p.vercel??null) || metadataHash(q.native ?? null) !== metadataHash(p.native ?? null) ||
      q.dispatchFromMs >= q.dispatchUntilMs || (dispatch && (!supportedDsaRunnerPolicy(p) ||
      at < q.dispatchFromMs || at >= q.dispatchUntilMs || p.verifiedAtMs > at || p.expiresAtMs <= at)))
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
      coverage.coveredBillingMonth !== current ||
      (!coverage.externalUnknownResolved && !(a.combined &&
        coverage.externalReservationEvidenceHash === metadataHash(a.combined))) ||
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
export const dsaAttemptSchema = z.object({ ...attemptSchema.innerType().shape,
  format: z.literal("v2"), policy: qualifiedDsaPolicySchema }).strict().superRefine((a, ctx) => {
  if (!qualifiedDsaPolicySchema.safeParse(a.policy).success || !instant.safeParse(a.claimedAtMs).success ||
      (a.consumedAtMs !== undefined && !instant.safeParse(a.consumedAtMs).success)) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_ATTEMPT" }); return;
  }
  let authorized = true;
  try { requireDsaQualification(a.dispatchQualification, a.policy, a.claimedAtMs, true);
    if (a.consumedAtMs !== undefined) requireDsaQualification(a.dispatchQualification, a.policy, a.consumedAtMs, true);
  } catch { authorized = false; }
  if (!authorized || a.dispatchId !== budgetDispatchId(a) || a.originMonth !== new Date(a.claimedAtMs).toISOString().slice(0, 7) ||
      a.policy.ownerUid !== a.ownerUid || a.policy.requestId !== a.requestId || a.policyHash !== qualifiedDsaPolicyHash(a.policy) ||
      a.reservedMicroUsd !== a.policy.worstCostMicroUsd || (a.gateState === "CONSUMED") !== (a.consumedAtMs !== undefined) ||
      (a.gateState === "CONSUMED" && !a.consumeStarted) || (a.gateState === "ABORTED_BEFORE_IO" && a.consumeStarted) ||
      (a.gateState === "ABORTED_BEFORE_IO") !== (a.localFenceHash !== undefined) ||
      (a.gateState === "UNCONSUMED" ? a.gateRevision !== 0 : a.gateRevision !== 1) ||
      (a.consumedAtMs !== undefined && a.consumedAtMs < a.claimedAtMs))
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DSA_ATTEMPT" });
});
export type DsaDispatchAttempt = z.infer<typeof dsaAttemptSchema>;
export type OwnedAttempt = DispatchAttempt | DsaDispatchAttempt;
export function parseOwnedAttempt(raw: unknown): OwnedAttempt {
  return z.object({ format: z.enum(["v1", "v2"]) }).passthrough().parse(raw).format === "v2" ?
    dsaAttemptSchema.parse(raw) : attemptSchema.parse(raw);
}
export function requireOwnedQualification(raw: unknown, p: QualifiedDispatchPolicy | QualifiedDsaPolicy, at: number, dispatch: boolean) {
  return p.format === "v2" ? requireDsaQualification(raw, p, at, dispatch) : requireQualification(raw, p, at, dispatch);
}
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
  providerId: token, responseIdentityHash: sha,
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
  entrypointHash: sha, harnessHash: sha, protocolHash: sha, native: versionsSchema.optional(),vercel:vercelPolicyBindingSchema.optional(),
  result: z.discriminatedUnion("kind", [z.object({ kind: z.literal("EVALUATED"), verdict: z.enum([
    "ACCEPTED", "WRONG_ANSWER", "COMPILE_ERROR", "RUNTIME_ERROR", "TIME_LIMIT", "MEMORY_LIMIT",
  ]) }).strict(), z.object({ kind: z.literal("FAILED_INFRA") }).strict()]),
}).strict();
export type ResultCertificate = z.infer<typeof certificateSchema>;
export function assertAssociation(p: { attemptId: string; dispatchId: string; target: unknown; imageId: string }, a: OwnedAttempt) {
  if (!("provider" in a.policy.target) && "providerId" in p && p.providerId!==undefined &&
      (typeof p.providerId!=="string"||!/^sb-[a-zA-Z0-9_-]{8,100}$/.test(p.providerId)))throw Error("LEGACY_RECEIPT_ID_MISMATCH");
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
export function requireOwnedResultIntegrity(c: ResultCertificate, a: OwnedAttempt, rawIntegrity: unknown, rawQualification: unknown) {
  if (a.format === "v1") return requireResultIntegrity(c, a, rawIntegrity, rawQualification);
  const i = integritySchema.parse(rawIntegrity), q = requireDsaQualification(rawQualification, a.policy, c.dispatchAuthorizedAtMs, false);
  if (i.mode !== "OPEN" || i.revision !== c.integrityRevision || c.policyHash !== a.policyHash ||
      c.qualificationRevision !== q.revision || c.qualificationHash !== metadataHash(q) || c.qualificationId !== a.policy.qualificationId ||
      c.dispatchAuthorizedAtMs < a.dispatchQualification.dispatchFromMs || c.dispatchAuthorizedAtMs >= a.dispatchQualification.dispatchUntilMs)
    throw Error("RESULT_INTEGRITY_QUARANTINED");
}
export const dsaReadinessReportSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("UNAVAILABLE") }).strict(),
  z.object({ kind: z.literal("READY"), implementationRevision: sha, policyHash: sha,
    observedAtMs: instant, expiresAtMs: instant }).strict(),
]);
export type DsaReadinessReport = z.infer<typeof dsaReadinessReportSchema>;
export function checkedDsaReadiness(raw: unknown, implementationRevision: string, policyHash: string, atMs: number) {
  sha.parse(implementationRevision); sha.parse(policyHash); instant.parse(atMs);
  const r = dsaReadinessReportSchema.parse(raw);
  if (r.kind !== "READY" || r.implementationRevision !== implementationRevision || r.policyHash !== policyHash ||
      r.observedAtMs > atMs || r.expiresAtMs <= atMs || r.expiresAtMs <= r.observedAtMs || r.expiresAtMs - r.observedAtMs > 30000)
    throw Error("DSA_READINESS_UNAVAILABLE");
  return r;
}
declare const dsaProofReadyBrand: unique symbol;
export type DsaProofReadinessHandle = Readonly<{ [dsaProofReadyBrand]: true }>;
export type DsaProofReadiness = Readonly<{ kind: "UNAVAILABLE" }> | Readonly<{ kind: "READY"; handle: DsaProofReadinessHandle }>;
const readyHandles = new WeakMap<object, { issuer: ProofAuthority; verifier: DsaProofVerifierPort;
  implementationRevision: string; hash: string; observedAtMs: number; expiresAtMs: number }>();
export type VerifiedOutcomeArtifact = { metadata: VerifiedExecutionOutcome; outputs?: readonly CompletedCaseOutput[] };
/** Trusted non-HTTP adapters authenticate original evidence, including durable readback. Never learner JSON. */
export interface ExecutionProofVerifier {
  receipt(raw: unknown, attempt: DispatchAttempt): Promise<VerifiedProviderReceipt>;
  outcome(raw: unknown, attempt: DispatchAttempt): Promise<VerifiedOutcomeArtifact>;
  finalCost(raw: unknown, attempt: DispatchAttempt): Promise<VerifiedFinalCost>;
}
export interface DsaProofVerifierPort extends ExecutionProofVerifier {
  readonly implementationRevision: string;
  dsaReadiness(fixedPolicyHash: string, atMs: number): DsaReadinessReport;
  receiptDsa(raw: unknown, attempt: DsaDispatchAttempt): Promise<VerifiedProviderReceipt>;
  outcomeDsa(raw: unknown, attempt: DsaDispatchAttempt): Promise<VerifiedOutcomeArtifact>;
  finalCostDsa(raw: unknown, attempt: DsaDispatchAttempt): Promise<VerifiedFinalCost>;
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
  private readonly dsaPort?: Readonly<{ object: DsaProofVerifierPort; implementationRevision: string;
    readiness: DsaProofVerifierPort["dsaReadiness"]; receipt: DsaProofVerifierPort["receiptDsa"];
    outcome: DsaProofVerifierPort["outcomeDsa"]; cost: DsaProofVerifierPort["finalCostDsa"] }>;
  constructor(private readonly verifier: ExecutionProofVerifier = unavailableVerifier, dsaVerifier?: DsaProofVerifierPort) {
    if (dsaVerifier !== undefined) {
      if (verifier !== dsaVerifier) throw Error("DSA_VERIFIER_INSTANCE_MISMATCH");
      const impl = sha.parse(dsaVerifier.implementationRevision);
      if ([dsaVerifier.dsaReadiness, dsaVerifier.receiptDsa, dsaVerifier.outcomeDsa, dsaVerifier.finalCostDsa].some(f => typeof f !== "function"))
        throw Error("INVALID_DSA_VERIFIER_PORT");
      this.dsaPort = Object.freeze({ object: dsaVerifier, implementationRevision: impl,
        readiness: dsaVerifier.dsaReadiness.bind(dsaVerifier), receipt: dsaVerifier.receiptDsa.bind(dsaVerifier),
        outcome: dsaVerifier.outcomeDsa.bind(dsaVerifier), cost: dsaVerifier.finalCostDsa.bind(dsaVerifier) });
    }
  }
  dsaReadiness(fixed: DsaFixedPolicy, atMs: number): DsaProofReadiness {
    if (!this.dsaPort) return { kind: "UNAVAILABLE" };
    try {
      const hash = qualifiedDsaFixedPolicyHash(fixed), p = this.dsaPort;
      const r = checkedDsaReadiness(p.readiness(hash, atMs), p.implementationRevision, hash, atMs);
      const handle = Object.freeze(Object.create(null)) as DsaProofReadinessHandle;
      readyHandles.set(handle, { issuer: this, verifier: p.object, implementationRevision: p.implementationRevision,
        hash, observedAtMs: r.observedAtMs, expiresAtMs: r.expiresAtMs });
      return { kind: "READY", handle };
    } catch { return { kind: "UNAVAILABLE" }; }
  }
  assertDsaReadiness(handle: DsaProofReadinessHandle, fixed: DsaFixedPolicy, atMs: number): void {
    const h = readyHandles.get(handle), p = this.dsaPort, hash = qualifiedDsaFixedPolicyHash(fixed);
    instant.parse(atMs);
    if (!h || !p || h.issuer !== this || h.verifier !== p.object || h.implementationRevision !== p.implementationRevision ||
        h.hash !== hash || atMs < h.observedAtMs || atMs >= h.expiresAtMs) throw Error("DSA_READINESS_UNAVAILABLE");
    checkedDsaReadiness(p.readiness(hash, atMs), p.implementationRevision, hash, atMs);
  }
  dsaReadinessExpiresAt(handle: DsaProofReadinessHandle, fixed: DsaFixedPolicy, atMs: number): number {
    this.assertDsaReadiness(handle, fixed, atMs); return readyHandles.get(handle)!.expiresAtMs;
  }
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
  private requireDsaPort() {
    if (!this.dsaPort) throw Error("PROOF_VERIFIER_UNAVAILABLE");
    return this.dsaPort;
  }
  async verifyDsaReceipt(raw: unknown, attempt: DsaDispatchAttempt) {
    const pinned = dsaAttemptSchema.parse(attempt);
    const data = receiptSchema.parse(await this.requireDsaPort().receipt(raw, dsaAttemptSchema.parse(pinned)));
    assertAssociation(data, pinned); return this.issue({ kind: "RECEIPT", data });
  }
  async verifyDsaOutcome(raw: unknown, attempt: DsaDispatchAttempt) {
    const pinned = dsaAttemptSchema.parse(attempt);
    const artifact = await this.requireDsaPort().outcome(raw, dsaAttemptSchema.parse(pinned));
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
  async verifyDsaFinalCost(raw: unknown, attempt: DsaDispatchAttempt) {
    const pinned = dsaAttemptSchema.parse(attempt);
    const data = costSchema.parse(await this.requireDsaPort().cost(raw, dsaAttemptSchema.parse(pinned)));
    assertAssociation(data, pinned);
    if (data.originalMonth !== pinned.originMonth) throw Error("WRONG_COST_ORIGIN");
    return this.issue({ kind: "COST", data });
  }
  /** The only issuer of no-provider-ID outcomes: an authenticated authoritative NOT_CREATED_FINAL proof. */
  noncreationOutcomeDsa(handle: ProofHandle, rawAttempt: DsaDispatchAttempt): ProofHandle {
    const a = dsaAttemptSchema.parse(rawAttempt), proof = this.read(handle);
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
  gradeDsa(handle: ProofHandle, job: ExecutionJob, attempt: DsaDispatchAttempt, integrity: unknown, qualification: unknown, bank: unknown): ProofHandle {
    attempt = dsaAttemptSchema.parse(attempt);
    const proof = this.read(handle);
    if (proof.kind !== "OUTCOME" || attempt.gateState !== "CONSUMED") throw Error("INVALID_GRADING_PROOF");
    assertAssociation(proof.data, attempt);
    const i = integritySchema.parse(integrity), p = attempt.policy;
    const currentQualification = requireDsaQualification(qualification, p, attempt.consumedAtMs!, false);
    if (i.mode !== "OPEN" || !sameBinding(job.binding, p.binding) || job.payloadHash !== p.payloadHash ||
        job.ownerUid !== p.ownerUid || job.requestId !== p.requestId || !supportedDsaRunnerPolicy(p))
      throw Error("UNQUALIFIED_GRADING");
    let result: ResultCertificate["result"];
    if (proof.data.kind === "COMPLETE_CASE_BUNDLE") {
      if(p.interface==='js-semantics-v1'){
        const nativeBank=parseNativeBank(bank);assertNativeBankSelection(nativeBank,p.dsa.selection);
        if(nativeBankDigest(nativeBank)!==p.suiteDigest||p.comparison!==nativeBank.comparison||p.comparisonRevision!==nativeBank.comparisonRevision)
          throw Error('INVALID_NATIVE_SUITE');
        const graded=compareNativeCases(nativeBank,proof.outputs!);
        result={kind:'EVALUATED',verdict:graded.verdict};
      }else{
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
      }
    } else result = proof.data.category === "INFRASTRUCTURE" ? { kind: "FAILED_INFRA" } :
      { kind: "EVALUATED", verdict: proof.data.category };
    const certificate = certificateSchema.parse({ format: "v1", attemptId: attempt.attemptId, dispatchId: attempt.dispatchId,
      sourceHash: p.binding.sourceHash, suiteDigest: p.suiteDigest, policyHash: attempt.policyHash,
      qualificationId: p.qualificationId, qualificationRevision: currentQualification.revision,
      qualificationHash: metadataHash(currentQualification), integrityRevision: i.revision,
      dispatchAuthorizedAtMs: attempt.consumedAtMs, outcomeHash: metadataHash({ kind: "OUTCOME", data: proof.data }), runtimeRevision: p.binding.runtimeRevision,
      imageId: p.imageId, comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision,
      entrypointHash: p.entrypointHash, harnessHash: p.harnessHash, protocolHash: p.protocolHash, ...(p.native?{native:p.native}:{}), ...(p.vercel?{vercel:p.vercel}:{}), result });
    return this.issue({ kind: "CERTIFICATE", data: certificate });
  }
}
