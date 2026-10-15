import { planVercelCapacityAcquire,planVercelCapacityRelease,vercelCapacityBindingSchema,vercelCapacitySlotSchema } from "./vercel-capacity";
import { consumeVercelStart, finishVercelStart, vercelStartSchema } from "./vercel-start";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { FieldValue, type Firestore, type Transaction } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { executionInputSchema, type ExecutionInput } from "../../../packages/contracts/src";
import { publicJob, sameBinding, transitionJob, type ExecutionJob } from "../../../packages/domain/src/execution-job";
import {
  admitBudget,
  budgetDispatchId,
  budgetMonthSchema,
  claimMoneyReservation,
  currentBudgetAuthority,
  requireBudgetProviderScope,
  moneyReservationSchema,
  reservationFingerprint,
  settleBudget,
  type MoneyReservation,
  planOwnedMoneyReceipt, planOwnedMoneyUnknown, planOwnedSettlement,
} from "./budget";
import {
  admitExecutionQuota,
  executionCounter,
  executionIdentity,
  storedExecutionJob,
  type ReviewedExecutionPolicy,
  planOwnedTerminal,
} from "./ledger";
import {
  qualifiedPolicySchema, qualifiedPolicyHash, qualificationSchema,
  admissionSchema, liabilitiesSchema, requirePaidAdmission, requireKnownOwnedLiability, changeLiability, requireQualification,
  attemptSchema, metadataHash, assertAssociation,
  certificateSchema, receiptSchema, outcomeSchema, costSchema, localFenceSchema,
  ProofAuthority, type ProofHandle, type QualifiedDispatchPolicy,
} from "./proofs";
import { dsaExecutionInputSchema, dsaCapabilitiesInputSchema, dsaCapabilitiesResultSchema, executionJobQuerySchema,
  dsaExecutionJobResultSchema, dsaExecutionCancelResultSchema, type DsaExecutionContext, type DsaExecutionJobResult,
  type DsaExecutionCancelResult, type DsaModeAvailability } from "../../../packages/contracts/src/execution";
import { checkedDsaPayload, createDsaPrivatePayload, dsaExecutionClientFingerprint, dsaExecutionContext, dsaExecutionIdentity,
  type DsaPrivatePayload } from "./dsa-identity";
import { resolveDsaRegistrationInTransaction, type DsaExecutionRegistrationPort } from "./registration";
import type { DsaRegistrationPort } from "../studio-dsa";
import type { ConfiguredExecutionProvider } from "./controller";
import { dsaAttemptSchema, parseOwnedAttempt, qualifiedDsaPolicySchema, qualifiedDsaPolicyHash, fixedDsaPolicy,
  qualifiedDsaFixedPolicyHash, requireOwnedQualification, requireFixedDsaQualification, requireOwnedResultIntegrity,
  checkedDsaReadiness, liabilityAuthoritySchema, type QualifiedDsaPolicy, type DsaFixedPolicy, type OwnedAttempt } from "./proofs";
import { ATOMIC_COORDINATION_OWNER, requireAtomicOwnership } from "./ownership";
import { inputDeliverySchema, consumeInputDelivery, finishInputDelivery } from "./input-delivery";
import { runnerInputProjection } from "./json-grader";
import {nativeInputProjection,prepareNativeInput} from './native-grader';
import {supportedDsaRunnerPolicy} from './proofs';

// Dormant payload admission only. Existing public/legacy limits are unchanged.
export const COORDINATOR_SOURCE_BYTES = 100_000;
export const COORDINATOR_CUSTOM_INPUT_BYTES = 262_144;
const hash = (value: string) => createHash("sha256").update(value, "utf8").digest("hex");
const ownerSchema = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const requestSchema = z.string().uuid();
const payloadSchema = z.object({
  schemaVersion: z.literal(1),
  ownerUid: ownerSchema,
  requestId: requestSchema,
  clientFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  source: z.string(),
  customInput: z.string().optional(),
  createdAtMs: z.number().int().positive().max(8_640_000_000_000_000),
  finalization: z.object({ format: z.literal("v1"), liabilityGenerationHash: z.string().regex(/^[a-f0-9]{64}$/) }).strict().optional(),
}).strict();
type Payload = z.infer<typeof payloadSchema>;
type Limits = { daily: number; concurrent: number };
function clockTime(now: number) {
  if (!Number.isSafeInteger(now) || now < 1 || now > 8_640_000_000_000_000)
    throw Error("INVALID_TIME");
  return now;
}
function utf8Within(value: string, limit: number) {
  if (Buffer.byteLength(value, "utf8") > limit) throw Error("INVALID_EXECUTION_PAYLOAD");
  const bytes = Buffer.from(value, "utf8");
  // Reject lone surrogates: lossy UTF8 hashing would otherwise alias distinct sources.
  if (bytes.toString("utf8") !== value)
    throw Error("INVALID_EXECUTION_PAYLOAD");
}
export function coordinatorInput(raw: unknown): ExecutionInput {
  const input = executionInputSchema.parse(raw);
  utf8Within(input.source, COORDINATOR_SOURCE_BYTES);
  if (input.customInput !== undefined)
    utf8Within(input.customInput, COORDINATOR_CUSTOM_INPUT_BYTES);
  return input;
}
/** Does not contain resolved test/runtime policy or any wall-clock timestamp. */
export function executionClientFingerprint(ownerUid: string, input: ExecutionInput) {
  ownerSchema.parse(ownerUid);
  const checked = coordinatorInput(input);
  return hash(JSON.stringify([
    ownerUid, checked.requestId, checked.problemRevision, checked.mode,
    checked.language, hash(checked.source),
    checked.customInput === undefined ? null : hash(checked.customInput),
  ]));
}
function privatePayload(ownerUid: string, input: ExecutionInput, createdAtMs: number): Payload {
  return payloadSchema.parse({
    schemaVersion: 1,
    ownerUid,
    requestId: input.requestId,
    clientFingerprint: executionClientFingerprint(ownerUid, input),
    source: input.source,
    ...(input.customInput === undefined ? {} : { customInput: input.customInput }),
    createdAtMs,
  });
}
function checkedPayload(raw: unknown, job: ExecutionJob): Payload {
  const payload = payloadSchema.parse(raw);
  if (payload.ownerUid !== job.ownerUid || payload.requestId !== job.requestId ||
      payload.createdAtMs !== job.createdAtMs) throw Error("PAYLOAD_IDENTITY_MISMATCH");
  const input = coordinatorInput({
    requestId: job.requestId,
    problemRevision: job.binding.problemRevision,
    source: payload.source,
    language: job.language,
    mode: job.mode,
    ...(payload.customInput === undefined ? {} : { customInput: payload.customInput }),
  });
  const rebuilt = executionIdentity(job.ownerUid, input, {
    problemRevision: input.problemRevision,
    language: input.language,
    testRevision: job.binding.testRevision,
    runtimeRevision: job.binding.runtimeRevision,
  }, job.createdAtMs);
  if (payload.clientFingerprint !== executionClientFingerprint(job.ownerUid, input) ||
      rebuilt.payloadHash !== job.payloadHash || !sameBinding(rebuilt.binding, job.binding))
    throw Error("PAYLOAD_BINDING_MISMATCH");
  return payload;
}
function checkedReservation(raw: unknown, job: ExecutionJob): MoneyReservation {
  const money = moneyReservationSchema.parse(raw);
  requireAtomicOwnership(job, money);
  if (money.ownerUid !== job.ownerUid || money.requestId !== job.requestId ||
      money.dispatchId !== budgetDispatchId(job) || money.payloadHash !== job.payloadHash ||
      !sameBinding(money.binding, job.binding) || money.createdAtMs !== job.createdAtMs ||
      money.month !== job.quotaDay.slice(0, 7)) throw Error("COORDINATOR_BINDING_MISMATCH");
  // Batch1 only creates these states. Later settlement/recovery needs its own reviewed coupling.
  if ((job.state === "PREPARED" && money.state !== "RESERVED") ||
      (job.state === "CANCELLED" && money.state !== "CANCELLED") ||
      (job.state !== "PREPARED" && job.state !== "CANCELLED" &&
        ["RESERVED", "CANCELLED"].includes(money.state)))
    throw Error("COORDINATOR_STATE_MISMATCH");
  return money;
}
function requireActive(rawQuota: unknown, rawDay: unknown) {
  const active = executionCounter(rawQuota, "active"), count = executionCounter(rawDay, "count");
  if (active < 1 || count < 1) throw Error("INVALID_QUOTA");
  return active;
}

type OwnedPayload = Payload | DsaPrivatePayload;
function checkedOwnedPayload(raw: unknown, job: ExecutionJob): OwnedPayload {
  const tag = z.object({ schemaVersion: z.union([z.literal(1), z.literal(2)]) }).passthrough().parse(raw);
  return tag.schemaVersion === 2 ? checkedDsaPayload(raw, job) : checkedPayload(raw, job);
}
declare const dsaCreatorBrand: unique symbol;
export type DsaCreationHandle = Readonly<{ [dsaCreatorBrand]: true }>;
type DsaFoundJob = Extract<DsaExecutionJobResult, { kind: "FOUND" }>;
export type DsaPreparation = Readonly<{ kind: "CREATED"; job: DsaFoundJob; creation: DsaCreationHandle }> |
  Readonly<{ kind: "REPLAY"; job: DsaFoundJob }>;
export type DsaCoordinatorDependencies = Readonly<{ executions: DsaExecutionRegistrationPort;
  publications: DsaRegistrationPort; provider: ConfiguredExecutionProvider; limits?: Readonly<Limits> }>;
const creators = new WeakMap<object, { issuer: ExecutionCoordinator; ownerUid: string; requestId: string;
  clientFingerprint: string; payloadHash: string; issuedAtMs: number; expiresAtMs: number }>();
export const dsaDispatchQueueSchema = z.object({ format: z.literal("dsa-dispatch-queue-v1"),
  ownerUid: ownerSchema, requestId: requestSchema, dispatchId: z.string().regex(/^[a-f0-9]{64}$/),
  payloadHash: z.string().regex(/^[a-f0-9]{64}$/), clientFingerprint: z.string().regex(/^[a-f0-9]{64}$/),
  createdAtMs: z.number().int().positive(), expiresAtMs: z.number().int().positive(),
}).strict().superRefine((q, ctx) => {
  if (q.dispatchId !== budgetDispatchId(q) || q.expiresAtMs <= q.createdAtMs || q.expiresAtMs - q.createdAtMs > 30000)
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "INVALID_DISPATCH_QUEUE" });
});

/** Internal preparation only: no provider, secrets, callable export, dispatcher or verdict. */
export class ExecutionCoordinator {
  private permits = new WeakMap<object, PermitIdentity>();
  constructor(private db: Firestore, private clock: () => number = Date.now,
    private proofs: ProofAuthority = new ProofAuthority(), private zeroPreIoProfiles: ReadonlySet<string> = new Set(), private dsa?: DsaCoordinatorDependencies) {
    this.zeroPreIoProfiles = new Set(z.array(z.string().regex(/^[a-f0-9]{64}$/)).parse([...zeroPreIoProfiles]));
    if (dsa) {
      const p = dsa.provider, impl = p.implementationRevision, ready = p.dsaReadiness?.bind(p),
        create = p.createDsaOnce?.bind(p), read = p.readDsaKnown?.bind(p);
      this.dsa = Object.freeze({ executions: dsa.executions, publications: dsa.publications,
        ...(dsa.limits ? { limits: Object.freeze({ ...dsa.limits }) } : {}),
        provider: Object.freeze({ get available() { return p.available === true; },
          createOnce: p.createOnce.bind(p), readKnown: p.readKnown.bind(p),
          ...(impl && ready && create && read ? { implementationRevision: impl, dsaReadiness: ready,
            createDsaOnce: create, readDsaKnown: read } : {}) }) });
    }
  }
  private refs(ownerUid: string, requestId: string) {
    ownerSchema.parse(ownerUid);
    requestSchema.parse(requestId);
    const dispatchId = budgetDispatchId({ ownerUid, requestId });
    return {
      dispatchId,
      job: this.db.doc(`executionOwners/${ownerUid}/jobs/${requestId}`),
      quota: this.db.doc(`executionOwners/${ownerUid}`),
      payload: this.db.doc(`executionPayloads/${dispatchId}`),
      money: this.db.doc(`executionBudgetDispatches/${dispatchId}`),
    };
  }
  prepare(ownerUid: string, rawInput: unknown, policy: ReviewedExecutionPolicy, limits: Limits, amountMicroUsd: number) {
    return this.prepareInternal(ownerUid, rawInput, policy, limits, amountMicroUsd, false);
  }
  /** New protocol only; requires initialized operator controls, never adopts a legacy reservation. */
  prepareQualified(ownerUid: string, rawInput: unknown, policy: ReviewedExecutionPolicy, limits: Limits, amountMicroUsd: number) {
    return this.prepareInternal(ownerUid, rawInput, policy, limits, amountMicroUsd, true);
  }
  private async prepareInternal(
    ownerUid: string,
    rawInput: unknown,
    policy: ReviewedExecutionPolicy,
    limits: Limits,
    amountMicroUsd: number,
    qualified: boolean,
  ) {
    const input = coordinatorInput(rawInput);
    const refs = this.refs(ownerUid, input.requestId);
    const fingerprint = executionClientFingerprint(ownerUid, input);
    // Snapshot trusted mutable arguments before the first await; retries must not reinterpret them.
    const pinnedPolicy = {
      problemRevision: policy.problemRevision,
      language: policy.language,
      testRevision: policy.testRevision,
      runtimeRevision: policy.runtimeRevision,
    };
    const pinnedLimits = { daily: limits.daily, concurrent: limits.concurrent };
    return this.db.runTransaction(async (tx) => {
      const [jobDoc, payloadDoc, moneyDoc] = await Promise.all([
        tx.get(refs.job), tx.get(refs.payload), tx.get(refs.money),
      ]);
      if (jobDoc.exists || payloadDoc.exists || moneyDoc.exists) {
        if (!jobDoc.exists || !payloadDoc.exists || !moneyDoc.exists)
          throw Error("INCOMPLETE_PREPARATION");
        const job = storedExecutionJob(jobDoc.data(), ownerUid, input.requestId);
        requireAtomicOwnership(job);
        const payload = checkedPayload(payloadDoc.data(), job);
        checkedReservation(moneyDoc.data(), job);
        if (qualified && !payload.finalization) throw Error("FINALIZATION_PROTOCOL_REQUIRED");
        clockTime(this.clock());
        if (payload.clientFingerprint !== fingerprint) throw Error("REQUEST_CONFLICT");
        // An existing receipt is observation only; never a fresh dispatch permission.
        return publicJob(job);
      }
      const readAt = clockTime(this.clock());
      const day = new Date(readAt).toISOString().slice(0, 10), month = day.slice(0, 7);
      const dayRef = refs.quota.collection("days").doc(day);
      const monthRef = this.db.doc(`executionBudgetMonths/${month}`);
      const [quotaDoc, dayDoc, monthDoc, authorityDoc] = await Promise.all([
        tx.get(refs.quota), tx.get(dayRef), tx.get(monthRef),
        tx.get(this.db.doc("executionBudgetAuthority/runner-main")),
      ]);
      const controlDocs = qualified ? await Promise.all([
        tx.get(this.db.doc("executionAdmissionControl/runner-main")),
        tx.get(this.db.doc("executionLiabilities/runner-main")),
        tx.get(this.db.doc("executionLiabilityAuthority/runner-main")),
      ]) : null;
      const now = clockTime(this.clock());
      if (now < readAt || new Date(now).toISOString().slice(0, 10) !== day)
        throw Error("ADMISSION_CLOCK_ROLLOVER");
      if (!monthDoc.exists) throw Error("BUDGET_NOT_INITIALIZED");
      const job = storedExecutionJob({
        ...executionIdentity(ownerUid, input, pinnedPolicy, now), coordinationOwner: ATOMIC_COORDINATION_OWNER,
      }, ownerUid, input.requestId);
      const quota = admitExecutionQuota(quotaDoc.data(), dayDoc.data(), pinnedLimits);
      const authority = currentBudgetAuthority(authorityDoc.data(), now);
      const control = controlDocs ? requirePaidAdmission({ authority: authorityDoc.data(), month: monthDoc.data(),
        admission: controlDocs[0]!.data(), liabilities: controlDocs[1]!.data(), liabilityAuthority: controlDocs[2]!.data() }, now) : null;
      const nextMonth = admitBudget(monthDoc.data(), authority, amountMicroUsd, now);
      const nextLiability = control ? changeLiability(control.liabilities, control.liabilities.generationHash, month, amountMicroUsd, 1) : null;
      const reservation = moneyReservationSchema.parse({
        dispatchId: refs.dispatchId,
        fingerprint: reservationFingerprint({ payloadHash: job.payloadHash, binding: job.binding, month, createdAtMs: now, amountMicroUsd, coordinationOwner: ATOMIC_COORDINATION_OWNER }),
        coordinationOwner: ATOMIC_COORDINATION_OWNER,
        payloadHash: job.payloadHash,
        ownerUid,
        requestId: input.requestId,
        binding: job.binding,
        month,
        amountMicroUsd,
        state: "RESERVED",
        createdAtMs: now,
        changedAtMs: now,
        authorityRevision: authority.revision,
      });
      // Everything above is read/validated; no external operation or nested transaction.
      tx.create(refs.job, job);
      tx.create(refs.payload, { ...privatePayload(ownerUid, input, now), ...(control ? {
        finalization: { format: "v1", liabilityGenerationHash: control.liabilities.generationHash },
      } : {}) });
      tx.create(refs.money, reservation);
      tx.set(refs.quota, { active: quota.active }, { merge: true });
      tx.set(dayRef, { count: quota.count });
      tx.set(monthRef, nextMonth);
      if (nextLiability) tx.set(this.db.doc("executionLiabilities/runner-main"), nextLiability);
      return publicJob(job);
    });
  }
  async claim(ownerUid: string, requestId: string): Promise<boolean> {
    const refs = this.refs(ownerUid, requestId);
    return this.db.runTransaction(async (tx) => {
      const [jobDoc, payloadDoc, moneyDoc] = await Promise.all([
        tx.get(refs.job), tx.get(refs.payload), tx.get(refs.money),
      ]);
      if (!jobDoc.exists) throw Error("NOT_FOUND");
      if (!payloadDoc.exists || !moneyDoc.exists) throw Error("INCOMPLETE_PREPARATION");
      const job = storedExecutionJob(jobDoc.data(), ownerUid, requestId);
      requireAtomicOwnership(job);
      const payload = checkedPayload(payloadDoc.data(), job);
      if (payload.finalization) throw Error("QUALIFIED_CLAIM_REQUIRED");
      const reservation = checkedReservation(moneyDoc.data(), job);
      if (job.state !== "PREPARED") return false;
      const [quotaDoc, dayDoc, monthDoc, authorityDoc] = await Promise.all([
        tx.get(refs.quota), tx.get(refs.quota.collection("days").doc(job.quotaDay)),
        tx.get(this.db.doc(`executionBudgetMonths/${reservation.month}`)),
        tx.get(this.db.doc("executionBudgetAuthority/runner-main")),
      ]);
      const now = clockTime(this.clock());
      requireActive(quotaDoc.data(), dayDoc.data());
      const nextMoney = claimMoneyReservation(reservation, monthDoc.data(), authorityDoc.data(), now);
      const nextJob = storedExecutionJob(transitionJob(job, "DISPATCHING", now), ownerUid, requestId);
      tx.set(refs.job, nextJob);
      tx.set(refs.money, nextMoney);
      // This is a persisted preparation result, not authorization to call a provider.
      return true;
    });
  }
  async cancelPrepared(ownerUid: string, requestId: string) {
    const refs = this.refs(ownerUid, requestId);
    return this.db.runTransaction(async (tx) => {
      const [jobDoc, payloadDoc, moneyDoc] = await Promise.all([
        tx.get(refs.job), tx.get(refs.payload), tx.get(refs.money),
      ]);
      if (!jobDoc.exists) throw Error("NOT_FOUND");
      if (!payloadDoc.exists || !moneyDoc.exists) throw Error("INCOMPLETE_PREPARATION");
      const job = storedExecutionJob(jobDoc.data(), ownerUid, requestId);
      requireAtomicOwnership(job);
      const payload = checkedPayload(payloadDoc.data(), job);
      const reservation = checkedReservation(moneyDoc.data(), job);
      if (job.state === "CANCELLED") return publicJob(job);
      if (job.state !== "PREPARED") throw Error("UNKNOWN_BUDGET_MUST_RECONCILE");
      const monthRef = this.db.doc(`executionBudgetMonths/${reservation.month}`);
      const [quotaDoc, dayDoc, monthDoc] = await Promise.all([
        tx.get(refs.quota), tx.get(refs.quota.collection("days").doc(job.quotaDay)), tx.get(monthRef),
      ]);
      const liabilityDoc = payload.finalization ? await tx.get(this.db.doc("executionLiabilities/runner-main")) : null;
      const nextLiability = liabilityDoc ? changeLiability(liabilityDoc.data(), payload.finalization!.liabilityGenerationHash,
        reservation.month, reservation.amountMicroUsd, -1) : null;
      const now = clockTime(this.clock());
      if (now < reservation.changedAtMs) throw Error("INVALID_TIME");
      const active = requireActive(quotaDoc.data(), dayDoc.data());
      const month = budgetMonthSchema.parse(monthDoc.data());
      if (month.month !== reservation.month) throw Error("WRONG_BUDGET_MONTH");
      const nextJob = storedExecutionJob(transitionJob(job, "CANCELLED", now), ownerUid, requestId);
      const nextMoney = moneyReservationSchema.parse({ ...reservation, state: "CANCELLED", changedAtMs: now });
      tx.set(refs.job, nextJob);
      tx.set(refs.money, nextMoney);
      tx.set(refs.quota, { active: active - 1 }, { merge: true });
      tx.set(monthRef, settleBudget(month, reservation.amountMicroUsd, 0));
      if (nextLiability) tx.set(this.db.doc("executionLiabilities/runner-main"), nextLiability);
      // Preserve admitted daily-attempt count and immutable payload for audit/replay.
      return publicJob(nextJob);
    });
  }

  private requireDsaDependencies() {
    if (!this.dsa || !this.dsa.limits) throw Error("DSA_CONFIGURATION_UNAVAILABLE");
    // Reuse the ledger's exact positive-safe-integer limits contract; never invent defaults.
    const limits = this.dsa.limits;
    if (![limits.daily, limits.concurrent].every(n => Number.isSafeInteger(n) && n > 0))
      throw Error("DSA_CONFIGURATION_UNAVAILABLE");
    return { ...this.dsa, limits };
  }
  private assertDsaPorts(fixed: DsaFixedPolicy, proof: import("./proofs").DsaProofReadinessHandle, now: number) {
    const { provider } = this.requireDsaDependencies();
    this.proofs.assertDsaReadiness(proof, fixed, now);
    if (!provider.available || !provider.dsaReadiness || !provider.createDsaOnce || !provider.readDsaKnown || !provider.implementationRevision)
      throw Error("PROVIDER_PORT_UNAVAILABLE");
    return checkedDsaReadiness(provider.dsaReadiness(qualifiedDsaFixedPolicyHash(fixed), now),
      provider.implementationRevision, qualifiedDsaFixedPolicyHash(fixed), now);
  }
  private async dsaPolicyFence(tx: Transaction, policy: QualifiedDsaPolicy) {
    const d = this.requireDsaDependencies();
    const found = await resolveDsaRegistrationInTransaction(tx, this.db, policy.dsa.selection, d.executions, d.publications);
    if (found.kind !== "AVAILABLE" || metadataHash(found.registration.policy) !== metadataHash(fixedDsaPolicy(policy)))
      throw Error("DSA_POLICY_UNAVAILABLE");
    const fixed = found.registration.policy, now = clockTime(this.clock()), ready = this.proofs.dsaReadiness(fixed, now);
    if (ready.kind !== "READY") throw Error("DSA_READINESS_UNAVAILABLE");
    this.assertDsaPorts(fixed, ready.handle, now);
    return { fixed, proof: ready.handle };
  }
  private async dsaAdmission(tx: Transaction, ownerUid: string, selection: DsaExecutionContext) {
    const d = this.requireDsaDependencies();
    const found = await resolveDsaRegistrationInTransaction(tx, this.db, selection, d.executions, d.publications);
    if (found.kind !== "AVAILABLE") throw Error(found.reason);
    const fixed = found.registration.policy, readAt = clockTime(this.clock()), day = new Date(readAt).toISOString().slice(0, 10), month = day.slice(0, 7);
    const paths = ["executionBudgetAuthority/runner-main", `executionBudgetMonths/${month}`,
      "executionAdmissionControl/runner-main", "executionLiabilities/runner-main", "executionLiabilityAuthority/runner-main",
      `executionQualifications/${fixed.qualificationId}`, `executionOwners/${ownerUid}`, `executionOwners/${ownerUid}/days/${day}`];
    const docs = await Promise.all(paths.map(path => tx.get(this.db.doc(path))));
    const now = clockTime(this.clock());
    if (now < readAt || new Date(now).toISOString().slice(0, 10) !== day) throw Error("ADMISSION_CLOCK_ROLLOVER");
    const raw = { authority: docs[0]!.data(), month: docs[1]!.data(), admission: docs[2]!.data(),
      liabilities: docs[3]!.data(), liabilityAuthority: docs[4]!.data() };
    const control = requirePaidAdmission(raw, now), qualification = requireFixedDsaQualification(docs[5]!.data(), fixed, now, true);
    requireBudgetProviderScope(control.authority, fixed.vercel?.providerScopeHash);
    const quota = admitExecutionQuota(docs[6]!.data(), docs[7]!.data(), d.limits);
    const nextMonth = admitBudget(raw.month, control.authority, fixed.worstCostMicroUsd, now);
    const readiness = this.proofs.dsaReadiness(fixed, now);
    if (readiness.kind !== "READY") throw Error("DSA_READINESS_UNAVAILABLE");
    const providerReady = this.assertDsaPorts(fixed, readiness.handle, now);
    const expiresAtMs = Math.min(now + 30000, fixed.expiresAtMs, qualification.dispatchUntilMs,
      control.authority.expiresAtMs, liabilityAuthoritySchema.parse(raw.liabilityAuthority).expiresAtMs,
      providerReady.expiresAtMs, this.proofs.dsaReadinessExpiresAt(readiness.handle, fixed, now));
    if (expiresAtMs <= now) throw Error("DSA_READINESS_UNAVAILABLE");
    return { found, fixed, raw, control, qualification, quota, nextMonth, day, month, now, expiresAtMs, proof: readiness.handle };
  }
  private dsaProjection(job: ExecutionJob, payload: DsaPrivatePayload): DsaFoundJob {
    return dsaExecutionJobResultSchema.parse({ schemaVersion: "dsa-execution-job-v1", kind: "FOUND", job: {
      ...payload.resolved.selection, requestId: job.requestId, sourceHash: job.binding.sourceHash,
      state: job.state, revision: job.revision, createdAtMs: job.createdAtMs, changedAtMs: job.changedAtMs,
      ...(job.state === "EVALUATED" ? { result: { kind: "TRUSTED_EVALUATION", verdict: job.verdict } } : {}),
    } }) as DsaFoundJob;
  }
  private async dsaObservation(tx: Transaction, s: Awaited<ReturnType<ExecutionCoordinator["owned"]>>): Promise<DsaFoundJob> {
    if (s.payload.schemaVersion !== 2 || (s.attempt && s.attempt.format !== "v2")) throw Error("DSA_PROTOCOL_REQUIRED");
    const result = await tx.get(s.r.result), a = s.attempt;
    if (result.exists) {
      if (!a || !["EVALUATED", "FAILED_INFRA"].includes(s.job.state) || a.gateState !== "CONSUMED") throw Error("INVALID_RESULT_STATE");
      const record = z.object({ format: z.literal("v1"), certificateHash: z.string().regex(/^[a-f0-9]{64}$/), certificate: certificateSchema }).strict().parse(result.data());
      const c = record.certificate, evidence = await tx.get(this.db.doc(`executionProofs/${record.certificateHash}`));
      this.requireRetained(evidence.data(), "CERTIFICATE", c);
      if (record.certificateHash !== metadataHash({ kind: "CERTIFICATE", data: c }) || c.policyHash !== a.policyHash ||
          c.attemptId !== a.attemptId || c.dispatchId !== a.dispatchId || c.sourceHash !== s.job.binding.sourceHash ||
          c.suiteDigest !== a.policy.suiteDigest || c.runtimeRevision !== a.policy.binding.runtimeRevision || c.imageId !== a.policy.imageId ||
          c.qualificationId !== a.policy.qualificationId || c.comparisonRevision !== a.policy.comparisonRevision || c.graderRevision !== a.policy.graderRevision ||
          c.entrypointHash !== a.policy.entrypointHash || c.harnessHash !== a.policy.harnessHash || c.protocolHash !== a.policy.protocolHash ||
          c.dispatchAuthorizedAtMs !== a.consumedAtMs || metadataHash(c.native ?? null) !== metadataHash(a.policy.native ?? null) || metadataHash(c.vercel??null)!==metadataHash(a.policy.vercel??null) ||
          c.result.kind !== s.job.state || (c.result.kind === "EVALUATED" && c.result.verdict !== s.job.verdict))
        throw Error("CERTIFICATE_BINDING_MISMATCH");
    } else if (s.job.state === "EVALUATED") throw Error("RESULT_REQUIRED");
    else if (s.job.state === "FAILED_INFRA") {
      if (!a || a.gateState !== "ABORTED_BEFORE_IO") throw Error("RESULT_REQUIRED");
      const fence = localFenceSchema.parse((await tx.get(this.db.doc(`executionLocalFences/${a.dispatchId}`))).data());
      if (metadataHash(fence) !== a.localFenceHash || fence.attemptId !== a.attemptId || fence.dispatchId !== a.dispatchId ||
          fence.ownerUid !== s.job.ownerUid || fence.requestId !== s.job.requestId || fence.permitSecretHash !== a.permitSecretHash ||
          fence.sourceHash !== s.job.binding.sourceHash || fence.policyHash !== a.policyHash ||
          metadataHash(fence.target) !== metadataHash(a.policy.target) || fence.originalMonth !== a.originMonth ||
          fence.preIoProfileHash !== a.policy.preIoProfileHash || fence.fencedAtMs !== s.job.changedAtMs || fence.fencedAtMs < a.claimedAtMs ||
          (fence.knownZero && (s.money.state !== "SETTLED" || s.money.finalCostMicroUsd !== 0 ||
            s.money.settlementKind !== "NOT_CREATED_FINAL" || s.money.settlementEvidenceHash !== a.localFenceHash))) throw Error("INVALID_LOCAL_FENCE");
    }
    return this.dsaProjection(s.job, s.payload);
  }
  async prepareDsa(ownerUid: string, rawInput: unknown): Promise<DsaPreparation> {
    const input = dsaExecutionInputSchema.parse(rawInput), r = this.finalRefs(ownerUid, input.requestId);
    const fingerprint = dsaExecutionClientFingerprint(ownerUid, input), selection = dsaExecutionContext(input);
    const committed = await this.db.runTransaction(async tx => {
      const [j, p, m, a, result] = await Promise.all([tx.get(r.job), tx.get(r.payload), tx.get(r.money), tx.get(r.attempt), tx.get(r.result)]);
      if (j.exists || p.exists || m.exists || a.exists || result.exists) {
        if (!j.exists || !p.exists || !m.exists) throw Error("INCOMPLETE_PREPARATION");
        const s = await this.owned(tx, ownerUid, input.requestId, false);
        if (s.payload.schemaVersion !== 2) throw Error("DSA_PROTOCOL_REQUIRED");
        if (s.payload.clientFingerprint !== fingerprint) throw Error("REQUEST_CONFLICT");
        return { kind: "REPLAY" as const, job: await this.dsaObservation(tx, s) };
      }
      const admission = await this.dsaAdmission(tx, ownerUid, selection), now = clockTime(this.clock());
      if (now < admission.now || new Date(now).toISOString().slice(0, 10) !== admission.day || now >= admission.expiresAtMs)
        throw Error("ADMISSION_CLOCK_ROLLOVER");
      requirePaidAdmission(admission.raw, now); requireFixedDsaQualification(admission.qualification, admission.fixed, now, true);
      this.assertDsaPorts(admission.fixed, admission.proof, now);
      const job = storedExecutionJob({ ...dsaExecutionIdentity(ownerUid, input, admission.found.resolved, now), coordinationOwner: ATOMIC_COORDINATION_OWNER }, ownerUid, input.requestId);
      const amount = admission.fixed.worstCostMicroUsd, control = admission.control, month = admission.month;
      const providerScopeHash=admission.fixed.vercel?.providerScopeHash;
      const payload = createDsaPrivatePayload(ownerUid, input, admission.found.resolved, now, control.liabilities.generationHash);
      const money = moneyReservationSchema.parse({ coordinationOwner: ATOMIC_COORDINATION_OWNER, dispatchId: r.dispatchId,
        fingerprint: reservationFingerprint({ payloadHash: job.payloadHash, binding: job.binding, month, createdAtMs: now, amountMicroUsd: amount, coordinationOwner: ATOMIC_COORDINATION_OWNER,...(providerScopeHash?{providerScopeHash}:{}) }),
        payloadHash: job.payloadHash, ownerUid, requestId: input.requestId, binding: job.binding, month,
        amountMicroUsd: amount, state: "RESERVED", createdAtMs: now, changedAtMs: now, authorityRevision: control.authority.revision,...(providerScopeHash?{providerScopeHash}:{}) });
      const liability = changeLiability(control.liabilities, control.liabilities.generationHash, month, amount, 1);
      tx.create(r.job, job); tx.create(r.payload, payload); tx.create(r.money, money);
      // Admission and the durable handoff commit together. Callable retries observe the same job;
      // they never enqueue a second provider creation or carry a serializable dispatch permit.
      tx.create(this.db.doc(`executionDispatchQueue/${r.dispatchId}`), dsaDispatchQueueSchema.parse({
        format: "dsa-dispatch-queue-v1", ownerUid, requestId: input.requestId, dispatchId: r.dispatchId,
        payloadHash: job.payloadHash, clientFingerprint: fingerprint, createdAtMs: now,
        expiresAtMs: Math.min(now + 30000, admission.expiresAtMs) }));
      tx.set(r.quota, { active: admission.quota.active }, { merge: true });
      tx.set(r.quota.collection("days").doc(admission.day), { count: admission.quota.count });
      tx.set(this.db.doc(`executionBudgetMonths/${month}`), admission.nextMonth);
      tx.set(this.db.doc("executionLiabilities/runner-main"), liability);
      return { kind: "CREATED" as const, job: this.dsaProjection(job, payload), payloadHash: job.payloadHash,
        createdAtMs: now, expiresAtMs: Math.min(now + 30000, admission.expiresAtMs) };
    });
    if (committed.kind === "REPLAY") return committed;
    const now = clockTime(this.clock());
    if (now < committed.createdAtMs || now >= committed.expiresAtMs) throw Error("CREATION_HANDLE_EXPIRED");
    const creation = Object.freeze(Object.create(null)) as DsaCreationHandle;
    creators.set(creation, { issuer: this, ownerUid, requestId: input.requestId, clientFingerprint: fingerprint,
      payloadHash: committed.payloadHash, issuedAtMs: now, expiresAtMs: committed.expiresAtMs });
    return { kind: "CREATED", job: committed.job, creation };
  }
  async claimDsaQualified(creation: DsaCreationHandle): Promise<DispatchPermit | null> {
    const c = creators.get(creation);
    if (!c || c.issuer !== this) throw Error("INVALID_OR_CONSUMED_CREATOR");
    // Delete only this issuer's handle, before even the fallible clock read and first await.
    creators.delete(creation); const initial = clockTime(this.clock());
    if (initial < c.issuedAtMs || initial >= c.expiresAtMs) throw Error("INVALID_OR_CONSUMED_CREATOR");
    const attemptId = randomUUID(), secretHash = hash(randomBytes(32).toString("hex"));
    const identity = await this.db.runTransaction(async tx => {
      const s = await this.owned(tx, c.ownerUid, c.requestId, false);
      if (s.payload.schemaVersion !== 2 || s.payload.clientFingerprint !== c.clientFingerprint || s.job.payloadHash !== c.payloadHash)
        throw Error("DSA_CREATOR_BINDING_MISMATCH");
      if (s.attempt || s.job.state !== "PREPARED") return null;
      const d = this.requireDsaDependencies(), found = await resolveDsaRegistrationInTransaction(tx, this.db, s.payload.resolved.selection, d.executions, d.publications);
      if (found.kind !== "AVAILABLE" || metadataHash(found.resolved) !== metadataHash(s.payload.resolved)) throw Error("DSA_POLICY_UNAVAILABLE");
      const policy = qualifiedDsaPolicySchema.parse({ ...found.registration.policy, ownerUid: c.ownerUid, requestId: c.requestId,
        payloadHash: s.job.payloadHash, clientFingerprint: s.payload.clientFingerprint, binding: s.job.binding });
      if (policy.worstCostMicroUsd !== s.money.amountMicroUsd) throw Error("POLICY_BINDING_MISMATCH");
      const controls = await this.dispatchControls(tx, policy, s.payload.finalization.liabilityGenerationHash,
        { originMonth: s.money.month, reservedMicroUsd: s.money.amountMicroUsd });
      const [quota, day] = await Promise.all([tx.get(s.r.quota), tx.get(s.r.quota.collection("days").doc(s.job.quotaDay))]);
      requireActive(quota.data(), day.data());
      const now = clockTime(this.clock());
      if (now < initial || now >= c.expiresAtMs) throw Error("CREATION_HANDLE_EXPIRED");
      requirePaidAdmission(controls.raw, now, s.payload.finalization.liabilityGenerationHash);
      requireOwnedQualification(controls.qualification, policy, now, true);
      if (!controls.dsa) throw Error("DSA_READINESS_UNAVAILABLE");
      this.assertDsaPorts(controls.dsa.fixed, controls.dsa.proof, now);
      const money = claimMoneyReservation(s.money, controls.month, controls.authority, now);
      let capacityWrite:{ref:ReturnType<Firestore["doc"]>;slot:unknown;binding:unknown}|undefined;
      if(policy.vercel){
        const scope=policy.vercel.providerScopeHash,refs=[0,1].map(i=>this.db.doc(`executionGlobalSlots/${scope}--${i}`));
        const snapshots=await Promise.all(refs.map(ref=>tx.get(ref)));
        const binding=vercelCapacityBindingSchema.parse({providerScopeHash:scope,dispatchId:s.r.dispatchId,attemptId,
          requestId:c.requestId,ownerUid:c.ownerUid,policyHash:qualifiedDsaPolicyHash(policy)});
        const plan=planVercelCapacityAcquire(snapshots.map(d=>d.exists?d.data():undefined),binding,now);
        if(plan.kind!=="ACQUIRED")throw Error("VERCEL_GLOBAL_CAPACITY_FULL");
        capacityWrite={ref:refs[plan.slot.slot]!,slot:plan.slot,binding:{...binding,slot:plan.slot.slot,generation:plan.slot.generation}};
      }
      const attempt = dsaAttemptSchema.parse({ format: "v2", coordinationOwner: ATOMIC_COORDINATION_OWNER,
        ownerUid: c.ownerUid, requestId: c.requestId, dispatchId: s.r.dispatchId, attemptId, permitSecretHash: secretHash,
        policy, dispatchQualification: controls.qualification, policyHash: qualifiedDsaPolicyHash(policy), claimAuthorityHash: metadataHash(controls.authority),
        originMonth: s.money.month, reservedMicroUsd: s.money.amountMicroUsd, liabilityGenerationHash: s.payload.finalization.liabilityGenerationHash,
        claimedAtMs: now, gateState: "UNCONSUMED", gateRevision: 0, consumeStarted: false });
      if(capacityWrite){tx.set(capacityWrite.ref,capacityWrite.slot as Record<string,unknown>);
        tx.create(this.db.doc(`executionVercelCapacityBindings/${s.r.dispatchId}`),capacityWrite.binding as Record<string,unknown>);}
      tx.create(s.r.attempt, attempt); tx.set(s.r.money, money);
      tx.set(s.r.job, storedExecutionJob(transitionJob(s.job, "DISPATCHING", now), c.ownerUid, c.requestId));
      return { ownerUid: c.ownerUid, requestId: c.requestId, attemptId, secretHash };
    });
    if (!identity) return null;
    const permit = Object.freeze(Object.create(null)) as DispatchPermit; this.permits.set(permit, identity); return permit;
  }
  /** Server worker only. A queue record may authorize an initial claim, never recreate a consumed permit.
   * At-least-once delivery is safe because claimDsaQualified atomically checks the attempt and PREPARED state. */
  async claimDsaScheduled(dispatchId: string): Promise<DispatchPermit | null> {
    z.string().regex(/^[a-f0-9]{64}$/).parse(dispatchId);
    const queued = await this.db.runTransaction(async tx => {
      const doc = await tx.get(this.db.doc(`executionDispatchQueue/${dispatchId}`));
      if (!doc.exists) throw Error("DISPATCH_QUEUE_NOT_FOUND");
      const q = dsaDispatchQueueSchema.parse(doc.data());
      if (q.dispatchId !== dispatchId) throw Error("DISPATCH_QUEUE_MISMATCH");
      const s = await this.owned(tx, q.ownerUid, q.requestId, false);
      if (s.payload.schemaVersion !== 2 || s.job.payloadHash !== q.payloadHash ||
          s.payload.clientFingerprint !== q.clientFingerprint || s.job.createdAtMs !== q.createdAtMs)
        throw Error("DISPATCH_QUEUE_MISMATCH");
      if (s.attempt || s.job.state !== "PREPARED") return null;
      const now = clockTime(this.clock());
      if (now < q.createdAtMs || now >= q.expiresAtMs) throw Error("DISPATCH_QUEUE_EXPIRED");
      return { q, now };
    });
    if (!queued) return null;
    const { q, now } = queued, creation = Object.freeze(Object.create(null)) as DsaCreationHandle;
    creators.set(creation, { issuer: this, ownerUid: q.ownerUid, requestId: q.requestId,
      clientFingerprint: q.clientFingerprint, payloadHash: q.payloadHash, issuedAtMs: now, expiresAtMs: q.expiresAtMs });
    return this.claimDsaQualified(creation);
  }
  async readDsaJob(ownerUid: string, rawQuery: unknown): Promise<DsaExecutionJobResult> {
    const { requestId } = executionJobQuerySchema.parse(rawQuery), r = this.finalRefs(ownerUid, requestId);
    return this.db.runTransaction(async tx => {
      const all = await Promise.all([tx.get(r.job), tx.get(r.payload), tx.get(r.money), tx.get(r.attempt), tx.get(r.result)]);
      if (all.every(s => !s.exists)) return dsaExecutionJobResultSchema.parse({ schemaVersion: "dsa-execution-job-v1", kind: "NOT_FOUND", requestId });
      return this.dsaObservation(tx, await this.owned(tx, ownerUid, requestId, false));
    });
  }
  async cancelDsaPrepared(ownerUid: string, rawQuery: unknown): Promise<DsaExecutionCancelResult> {
    return this.cancelDsaPreparedInternal(ownerUid, rawQuery);
  }
  /** Private expiry recovery only. An expired queue cannot cancel a claimed/consumed attempt. */
  async expireDsaScheduled(dispatchId: string) {
    z.string().regex(/^[a-f0-9]{64}$/).parse(dispatchId);
    const doc = await this.db.doc(`executionDispatchQueue/${dispatchId}`).get();
    const queue = dsaDispatchQueueSchema.parse(doc.data());
    if(queue.dispatchId!==dispatchId) throw Error("DISPATCH_QUEUE_MISMATCH");
    return this.cancelDsaPreparedInternal(queue.ownerUid,{requestId:queue.requestId},dispatchId);
  }
  private async cancelDsaPreparedInternal(ownerUid: string, rawQuery: unknown, expiredDispatchId?: string): Promise<DsaExecutionCancelResult> {
    const { requestId } = executionJobQuerySchema.parse(rawQuery), r = this.finalRefs(ownerUid, requestId);
    return this.db.runTransaction(async tx => {
      const all = await Promise.all([tx.get(r.job), tx.get(r.payload), tx.get(r.money), tx.get(r.attempt), tx.get(r.result)]);
      if (all.every(s => !s.exists)) return dsaExecutionCancelResultSchema.parse({ schemaVersion: "dsa-execution-cancel-v1", kind: "NOT_FOUND", requestId });
      const s = await this.owned(tx, ownerUid, requestId, false), observation = await this.dsaObservation(tx, s);
      if(expiredDispatchId!==undefined) {
        const queued=await tx.get(this.db.doc(`executionDispatchQueue/${expiredDispatchId}`));
        const queue=dsaDispatchQueueSchema.parse(queued.data());
        if(queue.ownerUid!==ownerUid || queue.requestId!==requestId || queue.dispatchId!==expiredDispatchId ||
          queue.payloadHash!==s.job.payloadHash || queue.clientFingerprint!==s.payload.clientFingerprint ||
          queue.createdAtMs!==s.job.createdAtMs) throw Error("DISPATCH_QUEUE_MISMATCH");
        const now=clockTime(this.clock());
        if(now<queue.createdAtMs)throw Error("INVALID_TIME");
        if(now<queue.expiresAtMs)throw Error("DISPATCH_QUEUE_NOT_EXPIRED");
      }
      if (s.job.state !== "PREPARED") return dsaExecutionCancelResultSchema.parse({ schemaVersion: "dsa-execution-cancel-v1",
        kind: s.job.state === "CANCELLED" ? "CANCELLED" : "NOT_CANCELLABLE", job: observation.job });
      if (s.payload.schemaVersion !== 2 || s.attempt) throw Error("INVALID_PRECLAIM_STATE");
      const monthRef = this.db.doc(`executionBudgetMonths/${s.money.month}`), liabilityRef = this.db.doc("executionLiabilities/runner-main");
      const [quota, day, monthDoc, liability] = await Promise.all([tx.get(r.quota), tx.get(r.quota.collection("days").doc(s.job.quotaDay)), tx.get(monthRef), tx.get(liabilityRef)]);
      const active = requireActive(quota.data(), day.data()), month = budgetMonthSchema.parse(monthDoc.data()), now = clockTime(this.clock());
      if (month.month !== s.money.month || now < s.money.changedAtMs) throw Error("INVALID_CANCEL_STATE");
      const nextLiability = changeLiability(liability.data(), s.payload.finalization.liabilityGenerationHash, s.money.month, s.money.amountMicroUsd, -1);
      const job = storedExecutionJob(transitionJob(s.job, "CANCELLED", now), ownerUid, requestId);
      tx.set(r.job, job); tx.set(r.money, moneyReservationSchema.parse({ ...s.money, state: "CANCELLED", changedAtMs: now }));
      tx.set(r.quota, { active: active - 1 }, { merge: true }); tx.set(monthRef, settleBudget(month, s.money.amountMicroUsd, 0)); tx.set(liabilityRef, nextLiability);
      return dsaExecutionCancelResultSchema.parse({ schemaVersion: "dsa-execution-cancel-v1", kind: "CANCELLED", job: this.dsaProjection(job, s.payload).job });
    });
  }
  async capabilitiesDsa(ownerUid: string, rawInput: unknown) {
    ownerSchema.parse(ownerUid);
    const input = dsaCapabilitiesInputSchema.parse(rawInput), { schemaVersion: _tag, publicExampleOrdinal, ...base } = input;
    return this.db.runTransaction(async tx => {
      const starts = clockTime(this.clock()); let expires = starts + 30000;
      const ready: Array<Awaited<ReturnType<ExecutionCoordinator["dsaAdmission"]>>> = [];
      const check = async (selection: DsaExecutionContext): Promise<DsaModeAvailability> => {
        try {
          const a = await this.dsaAdmission(tx, ownerUid, selection); ready.push(a); expires = Math.min(expires, a.expiresAtMs);
          return { available: true, policyRevision: a.fixed.policyRevision };
        } catch (error) {
          const code = error instanceof Error ? error.message : "";
          const reason: Extract<DsaModeAvailability, { available: false }>["reason"] =
            code === "UNSUPPORTED_BINDING" || code === "NOT_PUBLISHED" || code === "PUBLIC_RUN_FIXTURE_UNAVAILABLE" ? code :
            code === "QUALIFICATION_UNAVAILABLE" || code === "UNQUALIFIED_INTERFACE" ? "RUNNER_NOT_QUALIFIED" :
            ["ADMISSION_DISABLED", "MONTHLY_BUDGET_EXCEEDED", "QUOTA_EXCEEDED", "PRIOR_OR_FUTURE_LIABILITY"].includes(code) ? "ADMISSION_CLOSED" : "TEMPORARILY_UNAVAILABLE";
          return { available: false, reason };
        }
      };
      const run = await check({ ...base, mode: "run", publicExampleOrdinal }), submit = await check({ ...base, mode: "submit" });
      const now = clockTime(this.clock());
      if (now < starts || now >= expires) throw Error("CAPABILITY_OBSERVATION_EXPIRED");
      for (const a of ready) {
        requirePaidAdmission(a.raw, now); requireFixedDsaQualification(a.qualification, a.fixed, now, true);
        this.assertDsaPorts(a.fixed, a.proof, now);
      }
      return dsaCapabilitiesResultSchema.parse({ ...input, schemaVersion: "dsa-execution-capabilities-v1", run, submit,
        checkedAtMs: now, expiresAtMs: expires });
    });
  }

  private finalRefs(ownerUid: string, requestId: string) {
    const r = this.refs(ownerUid, requestId);
    return { ...r, attempt: this.db.doc(`executionAttempts/${r.dispatchId}`),
      result: this.db.doc(`executionResults/${r.dispatchId}`),
      cancel: this.db.doc(`executionCancelIntents/${r.dispatchId}`) };
  }
  private async owned(tx: Transaction, ownerUid: string, requestId: string, requireAttempt = true) {
    const r = this.finalRefs(ownerUid, requestId);
    const [j, p, m, a] = await Promise.all([tx.get(r.job), tx.get(r.payload), tx.get(r.money), tx.get(r.attempt)]);
    if (!j.exists || !p.exists || !m.exists) throw Error("INCOMPLETE_PREPARATION");
    const job = storedExecutionJob(j.data(), ownerUid, requestId), payload = checkedOwnedPayload(p.data(), job);
    const money = checkedReservation(m.data(), job);
    if (!payload.finalization) throw Error("FINALIZATION_PROTOCOL_REQUIRED");
    const attempt = a.exists ? parseOwnedAttempt(a.data()) : null;
    if (!attempt && !["PREPARED", "CANCELLED"].includes(job.state)) throw Error("NO_QUALIFIED_ATTEMPT");
    if (requireAttempt && !attempt) throw Error("NO_QUALIFIED_ATTEMPT");
    if (attempt) {
      requireAtomicOwnership(attempt, job, money);
      if ((payload.schemaVersion === 2) !== (attempt.format === "v2")) throw Error("ATTEMPT_PROTOCOL_MISMATCH");
      if (payload.schemaVersion === 2 && attempt.format === "v2" &&
          (metadataHash(payload.resolved.selection) !== metadataHash(attempt.policy.dsa.selection) ||
           payload.resolved.registrationDigest !== attempt.policy.dsa.registrationDigest ||
           payload.resolved.publicationEvidenceDigest !== attempt.policy.dsa.publicationEvidenceDigest))
        throw Error("DSA_ATTEMPT_CONTEXT_MISMATCH");
      if(metadataHash(money.providerScopeHash??null)!==metadataHash(attempt.policy.vercel?.providerScopeHash??null))throw Error("PROVIDER_MONEY_SCOPE_MISMATCH");
      if (attempt.ownerUid !== ownerUid || attempt.requestId !== requestId || attempt.dispatchId !== r.dispatchId ||
          attempt.policy.payloadHash !== job.payloadHash || !sameBinding(attempt.policy.binding, job.binding) ||
          attempt.policy.language !== job.language || attempt.policy.clientFingerprint !== payload.clientFingerprint ||
          attempt.reservedMicroUsd !== money.amountMicroUsd || attempt.originMonth !== money.month ||
          attempt.liabilityGenerationHash !== payload.finalization.liabilityGenerationHash)
        throw Error("ATTEMPT_BINDING_MISMATCH");
      if (["PREPARED", "CANCELLED"].includes(job.state) ||
          (attempt.gateState === "ABORTED_BEFORE_IO" && job.state !== "FAILED_INFRA") ||
          (job.state === "EVALUATED" && attempt.gateState !== "CONSUMED") ||
          (attempt.gateState === "UNCONSUMED" && ["RECEIPTED", "SETTLED"].includes(money.state)))
        throw Error("ATTEMPT_STATE_MISMATCH");
    }
    return { r, job, payload, money, attempt };
  }
  private async dispatchControls(tx: Transaction, policy: QualifiedDispatchPolicy | QualifiedDsaPolicy, generation: string,
    member: { originMonth: string; reservedMicroUsd: number }) {
    const readAt = clockTime(this.clock()), current = new Date(readAt).toISOString().slice(0, 7);
    const paths = ["executionBudgetAuthority/runner-main", `executionBudgetMonths/${current}`,
      "executionAdmissionControl/runner-main", "executionLiabilities/runner-main", "executionLiabilityAuthority/runner-main",
      `executionQualifications/${policy.qualificationId}`];
    const docs = await Promise.all(paths.map((path) => tx.get(this.db.doc(path))));
    const dsa = policy.format === "v2" ? await this.dsaPolicyFence(tx, policy) : undefined;
    const now = clockTime(this.clock());
    if (now < readAt || new Date(now).toISOString().slice(0, 7) !== current) throw Error("ADMISSION_CLOCK_ROLLOVER");
    const raw = { authority: docs[0]!.data(), month: docs[1]!.data(), admission: docs[2]!.data(),
      liabilities: docs[3]!.data(), liabilityAuthority: docs[4]!.data() };
    const control = requirePaidAdmission(raw, now, generation);
    requireBudgetProviderScope(control.authority, policy.vercel?.providerScopeHash);
    requireKnownOwnedLiability(control.liabilities, generation, member);
    requireOwnedQualification(docs[5]!.data(), policy, now, true);
    if (dsa) this.assertDsaPorts(dsa.fixed, dsa.proof, now);
    return { ...control, raw, qualification: docs[5]!.data(), now, dsa };
  }
  async claimQualified(ownerUid: string, requestId: string, rawPolicy: unknown): Promise<DispatchPermit | null> {
    const policy = qualifiedPolicySchema.parse(rawPolicy);
    const nonce = randomBytes(32).toString("hex"), secretHash = hash(nonce), attemptId = randomUUID();
    // Nonce is generated once outside the retry callback. Only the committed winner receives a handle.
    const identity = await this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId, false);
      if (s.payload.schemaVersion !== 1) throw Error("LEGACY_CLAIM_PROTOCOL_MISMATCH");
      if (s.attempt || s.job.state !== "PREPARED") return null;
      if (policy.ownerUid !== ownerUid || policy.requestId !== requestId || policy.payloadHash !== s.job.payloadHash ||
          !sameBinding(policy.binding, s.job.binding) || policy.clientFingerprint !== s.payload.clientFingerprint ||
          policy.language !== s.job.language || policy.worstCostMicroUsd !== s.money.amountMicroUsd)
        throw Error("POLICY_BINDING_MISMATCH");
      const c = await this.dispatchControls(tx, policy, s.payload.finalization!.liabilityGenerationHash,
        { originMonth: s.money.month, reservedMicroUsd: s.money.amountMicroUsd });
      const [quota, day] = await Promise.all([tx.get(s.r.quota), tx.get(s.r.quota.collection("days").doc(s.job.quotaDay))]);
      requireActive(quota.data(), day.data());
      const now = clockTime(this.clock());
      requirePaidAdmission(c.raw, now, s.payload.finalization!.liabilityGenerationHash);
      requireQualification(c.qualification, policy, now, true);
      const nextMoney = claimMoneyReservation(s.money, c.month, c.authority, now);
      const attempt = parseOwnedAttempt({ format: "v1", coordinationOwner: ATOMIC_COORDINATION_OWNER,
        ownerUid, requestId, dispatchId: s.r.dispatchId, attemptId, permitSecretHash: secretHash,
        policy, dispatchQualification: qualificationSchema.parse(c.qualification), policyHash: qualifiedPolicyHash(policy), claimAuthorityHash: metadataHash(c.authority),
        originMonth: s.money.month, reservedMicroUsd: s.money.amountMicroUsd,
        liabilityGenerationHash: s.payload.finalization!.liabilityGenerationHash,
        claimedAtMs: now, gateState: "UNCONSUMED", gateRevision: 0, consumeStarted: false });
      tx.create(s.r.attempt, attempt);
      tx.set(s.r.job, storedExecutionJob(transitionJob(s.job, "DISPATCHING", now), ownerUid, requestId));
      tx.set(s.r.money, nextMoney);
      return { ownerUid, requestId, attemptId, secretHash };
    });
    if (!identity) return null;
    const permit = Object.freeze(Object.create(null)) as DispatchPermit;
    this.permits.set(permit, identity); return permit;
  }
  /** Synchronous one-shot consumption occurs before controller's first await. Serialization cannot copy it. */
  takePermit(permit: DispatchPermit): PermitIdentity {
    const identity = this.permits.get(permit);
    if (!identity) throw Error("INVALID_OR_CONSUMED_PERMIT");
    this.permits.delete(permit); return { ...identity };
  }
  private requirePermit(a: OwnedAttempt, identity: PermitIdentity) {
    if (a.attemptId !== identity.attemptId || a.ownerUid !== identity.ownerUid || a.requestId !== identity.requestId ||
        a.permitSecretHash !== identity.secretHash) throw Error("FOREIGN_PERMIT");
  }
  /** A durable conservative intent fences off local-zero recovery before the fallible consume acknowledgement. */
  async beginConsume(identity: PermitIdentity) {
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, identity.ownerUid, identity.requestId), a = s.attempt!;
      this.requirePermit(a, identity);
      if (a.gateState !== "UNCONSUMED" || a.consumeStarted || s.job.state !== "DISPATCHING" || s.money.state !== "DISPATCHING")
        throw Error("GATE_ALREADY_USED");
      await this.dispatchControls(tx, a.policy, a.liabilityGenerationHash, a);
      tx.set(s.r.attempt, parseOwnedAttempt({ ...a, consumeStarted: true })); return a.format;
    });
  }
  async consumeGate(identity: PermitIdentity) {
    return attemptSchema.parse(await this.consumeGateInternal(identity, "v1"));
  }
  async consumeDsaGate(identity: PermitIdentity) {
    return dsaAttemptSchema.parse(await this.consumeGateInternal(identity, "v2"));
  }
  private async consumeGateInternal(identity: PermitIdentity, expectedFormat: "v1" | "v2") {
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, identity.ownerUid, identity.requestId), a = s.attempt!;
      this.requirePermit(a, identity);
      if (a.format !== expectedFormat) throw Error("CONSUME_PROTOCOL_MISMATCH");
      if (a.gateState !== "UNCONSUMED" || !a.consumeStarted || s.job.state !== "DISPATCHING") throw Error("GATE_ALREADY_USED");
      const c = await this.dispatchControls(tx, a.policy, a.liabilityGenerationHash, a);
      const [quota, day] = await Promise.all([tx.get(s.r.quota), tx.get(s.r.quota.collection("days").doc(s.job.quotaDay))]);
      requireActive(quota.data(), day.data());
      const now = clockTime(this.clock());
      requirePaidAdmission(c.raw, now, a.liabilityGenerationHash); requireOwnedQualification(c.qualification, a.policy, now, true);
      if (s.money.state !== "DISPATCHING" || s.money.month !== c.month.month || c.month.heldMicroUsd < a.reservedMicroUsd || now < a.claimedAtMs)
        throw Error("INVALID_DISPATCH_HOLD");
      if (c.dsa) this.assertDsaPorts(c.dsa.fixed, c.dsa.proof, now);
      const consumed = parseOwnedAttempt({ ...a, gateState: "CONSUMED", gateRevision: 1, consumedAtMs: now });
      tx.set(s.r.attempt, consumed); return consumed;
    });
  }
  async preIoFence(identity: PermitIdentity) {
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, identity.ownerUid, identity.requestId), a = s.attempt!;
      this.requirePermit(a, identity);
      if (a.gateState !== "CONSUMED" || s.job.state !== "DISPATCHING" || s.money.state !== "DISPATCHING") throw Error("GATE_NOT_DISPATCHABLE");
      const c = await this.dispatchControls(tx, a.policy, a.liabilityGenerationHash, a);
      const cancellation = await tx.get(s.r.cancel);
      if (cancellation.exists) throw Error("CANCEL_INTENT_PENDING");
      if (s.money.month !== c.month.month || c.month.heldMicroUsd < a.reservedMicroUsd) throw Error("INVALID_DISPATCH_HOLD");
      return { attempt: a, payload: s.payload, raw: c.raw, qualification: c.qualification, readAt: c.now, dsa: c.dsa };
    });
  }
  /** Last synchronous clock/authority check; controller invokes create immediately after this returns. */
  validatePreIo(fence: Awaited<ReturnType<ExecutionCoordinator["preIoFence"]>>) {
    const now = clockTime(this.clock());
    if (now < fence.readAt) throw Error("INVALID_TIME");
    requirePaidAdmission(fence.raw, now, fence.attempt.liabilityGenerationHash);
    requireKnownOwnedLiability(fence.raw.liabilities, fence.attempt.liabilityGenerationHash, fence.attempt);
    requireOwnedQualification(fence.qualification, fence.attempt.policy, now, true);
    if (fence.attempt.format === "v2") {
      if (!fence.dsa) throw Error("DSA_READINESS_UNAVAILABLE");
      this.assertDsaPorts(fence.dsa.fixed, fence.dsa.proof, now);
    }
  }
  async inspect(ownerUid: string, requestId: string) {
    const snapshot = await this.inspectOwned(ownerUid, requestId);
    if (snapshot.attempt.format !== "v1") throw Error("LEGACY_INSPECT_PROTOCOL_MISMATCH");
    return { ...snapshot, attempt: snapshot.attempt };
  }
  async inspectOwned(ownerUid: string, requestId: string) {
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId);
      const [integrity, qualification] = await Promise.all([tx.get(this.db.doc("executionResultIntegrity/current")),
        tx.get(this.db.doc(`executionQualifications/${s.attempt!.policy.qualificationId}`))]);
      return { attempt: s.attempt!, job: s.job, money: s.money, integrity: integrity.data(), qualification: qualification.data() };
    });
  }
  async retain(ownerUid: string, requestId: string, handle: ProofHandle) {
    const proof = this.proofs.read(handle), digest = metadataHash({ kind: proof.kind, data: proof.data });
    await this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const evidenceRef = this.db.doc(`executionProofs/${digest}`), previous = await tx.get(evidenceRef);
      if (proof.data.attemptId !== a.attemptId || proof.data.dispatchId !== a.dispatchId) throw Error("FOREIGN_PROOF");
      if (proof.kind !== "CERTIFICATE" && (proof.data.evidence.verifiedAtMs < a.claimedAtMs ||
          proof.data.evidence.verifiedAtMs > clockTime(this.clock()))) throw Error("INVALID_PROOF_TIME");
      const record = { format: "v1", coordinationOwner: ATOMIC_COORDINATION_OWNER, kind: proof.kind, data: proof.data };
      if (previous.exists) {
        if (metadataHash(previous.data()) !== metadataHash(record)) throw Error("CONFLICTING_RETAINED_PROOF");
        return;
      }
      tx.create(evidenceRef, record);
    });
    return digest;
  }
  async recordReceipt(ownerUid: string, requestId: string, handle: ProofHandle) {
    const proof = this.proofs.read(handle);
    if (proof.kind !== "RECEIPT") throw Error("RECEIPT_REQUIRED");
    const retained = await this.retain(ownerUid, requestId, handle);
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const evidence = await tx.get(this.db.doc(`executionProofs/${retained}`));
      this.requireRetained(evidence.data(), "RECEIPT", proof.data);
      const receipt = receiptSchema.parse(proof.data); assertAssociation(receipt, a);
      if (a.gateState !== "CONSUMED") throw Error("RECEIPT_WITHOUT_CONSUMED_GATE");
      const receiptIndexRef=a.policy.vercel?this.db.doc(`executionVercelReceipts/${a.dispatchId}`):undefined;
      const receiptIndex=receiptIndexRef?await tx.get(receiptIndexRef):undefined;
      const index={format:"vercel-receipt-index-v1",ownerUid,requestId,dispatchId:a.dispatchId,attemptId:a.attemptId,
        providerScopeHash:a.policy.vercel?.providerScopeHash,providerId:receipt.providerId,receiptDigest:retained};
      if(receiptIndex?.exists&&metadataHash(receiptIndex.data())!==metadataHash(index))throw Error("CONFLICTING_VERCEL_RECEIPT_INDEX");
      const next = planOwnedMoneyReceipt(s.money, receipt.providerId, clockTime(this.clock()));
      if (next !== s.money) tx.set(s.r.money, next);
      if(receiptIndexRef&&!receiptIndex?.exists)tx.create(receiptIndexRef,index);
      return publicJob(s.job);
    });
  }
  private requireRetained(raw: unknown, kind: string, data: unknown) {
    const record = z.object({ format: z.literal("v1"), coordinationOwner: z.literal(ATOMIC_COORDINATION_OWNER),
      kind: z.enum(["RECEIPT", "OUTCOME", "COST", "CERTIFICATE"]), data: z.unknown() }).strict().parse(raw);
    if (record.kind !== kind || metadataHash(record.data) !== metadataHash(data)) throw Error("RETAINED_PROOF_MISMATCH");
  }

  /** CREATE receipt and global slot are prerequisites; this never starts code. */
  async prepareVercelStart(ownerUid: string, requestId: string, receiptHandle: ProofHandle, commandBodyHash: string) {
    const proof = this.proofs.read(receiptHandle);
    if (proof.kind !== "RECEIPT") throw Error("RECEIPT_REQUIRED");
    z.string().regex(/^[a-f0-9]{64}$/).parse(commandBodyHash);
    const retained = metadataHash({ kind: proof.kind, data: proof.data });
    return this.db.runTransaction(async tx => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      if (a.format !== "v2" || !a.policy.vercel || a.gateState !== "CONSUMED" || s.money.state !== "RECEIPTED" ||
        s.money.providerId !== proof.data.providerId || s.job.state !== "DISPATCHING") throw Error("INVALID_VERCEL_START_BINDING");
      const ref = this.db.doc(`executionVercelStarts/${a.dispatchId}`);
      const [previous, evidence, capacity] = await Promise.all([tx.get(ref), tx.get(this.db.doc(`executionProofs/${retained}`)),
        tx.get(this.db.doc(`executionVercelCapacityBindings/${a.dispatchId}`))]);
      this.requireRetained(evidence.data(), "RECEIPT", proof.data); assertAssociation(proof.data, a);
      const slot = vercelCapacityBindingSchema.extend({slot:z.union([z.literal(0),z.literal(1)]),generation:z.number().int().positive()}).parse(capacity.data());
      const held = vercelCapacitySlotSchema.parse((await tx.get(this.db.doc(`executionGlobalSlots/${slot.providerScopeHash}--${slot.slot}`))).data());
      if (slot.attemptId !== a.attemptId || slot.ownerUid !== ownerUid || slot.requestId !== requestId ||
        slot.dispatchId !== a.dispatchId || slot.policyHash !== a.policyHash || slot.providerScopeHash !== a.policy.vercel.providerScopeHash ||
        held.state !== "HELD" || held.attemptId !== a.attemptId || held.generation !== slot.generation || held.policyHash !== a.policyHash)
        throw Error("INVALID_VERCEL_START_CAPACITY");
      const binding = { format: "vercel-start-fence-v1" as const, provider: "vercel-sandbox" as const,
        ownerUid, requestId, attemptId: a.attemptId, dispatchId: a.dispatchId, providerScopeHash: a.policy.vercel.providerScopeHash,
        receiptHash: metadataHash(proof.data), imageDigest: a.policy.imageId, sessionId: proof.data.providerId,
        sandboxName: `dsa-${a.dispatchId.slice(0,59)}`, sourceHash: s.job.binding.sourceHash, suiteDigest: a.policy.suiteDigest,
        runtimeProfileHash: a.policy.vercel.profileHash, commandBodyHash };
      if (previous.exists) {
        const record = vercelStartSchema.parse(previous.data());
        for (const key of Object.keys(binding) as Array<keyof typeof binding>)
          if (record[key] !== binding[key]) throw Error("CONFLICTING_VERCEL_START");
        return record;
      }
      await this.dispatchControls(tx, a.policy, a.liabilityGenerationHash, { originMonth: a.originMonth, reservedMicroUsd: a.reservedMicroUsd });
      const at = clockTime(this.clock());
      const record = vercelStartSchema.parse({ ...binding, state: "PREPARED", revision: 0,
        preparedAtMs: at, changedAtMs: at, expiresAtMs: at + 15000 });
      tx.create(ref, record); return record;
    });
  }
  async consumeVercelStart(ownerUid: string, requestId: string, consumptionId: string) {
    return this.db.runTransaction(async tx => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const ref = this.db.doc(`executionVercelStarts/${a.dispatchId}`), record = vercelStartSchema.parse((await tx.get(ref)).data());
      if (a.format !== "v2" || !a.policy.vercel || record.attemptId !== a.attemptId || record.ownerUid !== ownerUid ||
        record.requestId !== requestId || record.dispatchId !== a.dispatchId || record.providerScopeHash !== a.policy.vercel.providerScopeHash ||
        record.sessionId !== s.money.providerId || s.money.state !== "RECEIPTED" || s.job.state !== "DISPATCHING")
        throw Error("INVALID_VERCEL_START_BINDING");
      await this.dispatchControls(tx, a.policy, a.liabilityGenerationHash, { originMonth: a.originMonth, reservedMicroUsd: a.reservedMicroUsd });
      const next = consumeVercelStart(record, consumptionId, clockTime(this.clock())); tx.set(ref, next); return next;
    });
  }
  async acknowledgeVercelStart(ownerUid: string, requestId: string, consumptionId: string, commandId?: string) {
    return this.db.runTransaction(async tx => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const ref = this.db.doc(`executionVercelStarts/${a.dispatchId}`), record = vercelStartSchema.parse((await tx.get(ref)).data());
      if (record.ownerUid !== ownerUid || record.requestId !== requestId || record.attemptId !== a.attemptId ||
        record.sessionId !== s.money.providerId) throw Error("INVALID_VERCEL_START_BINDING");
      const next = finishVercelStart(record, consumptionId, { acknowledged: commandId !== undefined,
        ...(commandId === undefined ? {} : { commandId }) }, clockTime(this.clock())); tx.set(ref, next); return next;
    });
  }

  /** Private preparation after verified receipt persistence. No write/EOF happens here. */
  async prepareInputDelivery(ownerUid: string, requestId: string, receiptHandle: ProofHandle, privateBank: unknown) {
    const proof = this.proofs.read(receiptHandle);
    if (proof.kind !== "RECEIPT") throw Error("RECEIPT_REQUIRED");
    const retained = metadataHash({ kind: proof.kind, data: proof.data });
    const native=z.object({format:z.literal('dsa-native-bank-v1')}).passthrough().safeParse(privateBank).success;
    const projection = native?nativeInputProjection(privateBank):runnerInputProjection(privateBank);
    return this.db.runTransaction(async tx => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const ref = this.db.doc(`executionInputDeliveries/${a.dispatchId}`);
      const [previous, evidence] = await Promise.all([tx.get(ref), tx.get(this.db.doc(`executionProofs/${retained}`))]);
      const start = a.policy.vercel ? vercelStartSchema.parse((await tx.get(this.db.doc(`executionVercelStarts/${a.dispatchId}`))).data()) : undefined;
      if (start && (start.state !== "ACKNOWLEDGED" || start.attemptId !== a.attemptId || start.sessionId !== proof.data.providerId ||
        start.providerScopeHash !== a.policy.vercel!.providerScopeHash || start.receiptHash !== metadataHash(proof.data)))
        throw Error("VERCEL_START_NOT_ACKNOWLEDGED");
      this.requireRetained(evidence.data(), "RECEIPT", proof.data);
      assertAssociation(proof.data, a);
      if (a.format !== "v2" || s.payload.schemaVersion !== 2 || a.gateState !== "CONSUMED" ||
          s.money.state !== "RECEIPTED" || s.money.providerId !== proof.data.providerId || s.job.state !== "DISPATCHING" ||
          !supportedDsaRunnerPolicy(a.policy) || (native?a.policy.interface!=='js-semantics-v1':a.policy.interface!=='json-solve-v1') ||
          projection.suiteDigest !== a.policy.suiteDigest || projection.problemRevision !== s.job.binding.problemRevision ||
          projection.comparison !== a.policy.comparison || projection.comparisonRevision !== a.policy.comparisonRevision)
        throw Error("INVALID_INPUT_DELIVERY_BINDING");
      const raw = native?prepareNativeInput(s.payload.request,privateBank).rawInput:JSON.stringify({ format: "feedcode-json-input-v1", language: a.policy.language,
        source: s.payload.request.source, inputs: 'inputs' in projection?projection.inputs:undefined });
      if (Buffer.byteLength(raw, "utf8") > 2097152 || Buffer.from(raw).toString("utf8") !== raw)
        throw Error("INVALID_INPUT_DELIVERY_PAYLOAD");
      const inputDigest = hash(raw), now = clockTime(this.clock());
      const binding = { format: "feedcode-input-delivery-v1" as const, ownerUid, requestId,
        attemptId: a.attemptId, dispatchId: a.dispatchId, providerId: proof.data.providerId,
        ...(a.policy.vercel?{providerScopeHash:a.policy.vercel.providerScopeHash}:{}),imageId: a.policy.imageId, policyHash: a.policyHash, sourceHash: s.job.binding.sourceHash,
        suiteDigest: a.policy.suiteDigest, inputDigest, receiptDigest: retained };
      if (previous.exists) {
        const record = inputDeliverySchema.parse(previous.data());
        for (const key of Object.keys(binding) as Array<keyof typeof binding>)
          if (record[key] !== binding[key]) throw Error("CONFLICTING_INPUT_DELIVERY");
        return { record, raw };
      }
      // Receipt verification time cannot extend the sandbox's actual input readiness window.
      const inputStartedAtMs = start?.preparedAtMs ?? a.consumedAtMs!;
      const expiresAtMs = inputStartedAtMs + 15000;
      if (now < inputStartedAtMs || now >= expiresAtMs) throw Error("INPUT_DELIVERY_EXPIRED");
      const record = inputDeliverySchema.parse({ ...binding, state: "PREPARED", revision: 0,
        preparedAtMs: now, changedAtMs: now, expiresAtMs });
      tx.create(ref, record); return { record, raw };
    });
  }

  /** Atomic consume before delivery I/O. Concurrent/duplicate calls cannot regain permission. */
  async consumeInput(ownerUid: string, requestId: string, inputDigest: string, consumptionId: string) {
    return this.db.runTransaction(async tx => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const ref = this.db.doc(`executionInputDeliveries/${a.dispatchId}`), doc = await tx.get(ref);
      const record = inputDeliverySchema.parse(doc.data());
      const evidence = await tx.get(this.db.doc(`executionProofs/${record.receiptDigest}`));
      const receipt = receiptSchema.parse(z.object({ data: z.unknown() }).passthrough().parse(evidence.data()).data);
      this.requireRetained(evidence.data(), "RECEIPT", receipt); assertAssociation(receipt, a);
      if (a.format !== "v2" || !supportedDsaRunnerPolicy(a.policy) ||
          record.ownerUid !== ownerUid || record.requestId !== requestId || record.attemptId !== a.attemptId ||
          record.dispatchId !== a.dispatchId || record.inputDigest !== inputDigest || record.policyHash !== a.policyHash ||
          record.sourceHash !== s.job.binding.sourceHash || record.suiteDigest !== a.policy.suiteDigest ||
          record.imageId !== a.policy.imageId || record.providerId !== receipt.providerId ||
          record.providerId !== s.money.providerId || s.money.state !== "RECEIPTED" ||
          a.gateState !== "CONSUMED" || s.job.state !== "DISPATCHING") throw Error("INVALID_INPUT_DELIVERY_BINDING");
      const consumed = consumeInputDelivery(record, consumptionId, clockTime(this.clock()));
      tx.set(ref, consumed); return consumed;
    });
  }

  async acknowledgeInput(ownerUid: string, requestId: string, consumptionId: string, acknowledged: boolean) {
    return this.db.runTransaction(async tx => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const ref = this.db.doc(`executionInputDeliveries/${a.dispatchId}`), doc = await tx.get(ref);
      const record = inputDeliverySchema.parse(doc.data());
      if (record.attemptId !== a.attemptId || record.ownerUid !== ownerUid || record.requestId !== requestId ||
          record.dispatchId !== a.dispatchId) throw Error("INVALID_INPUT_DELIVERY_BINDING");
      const next = finishInputDelivery(record, consumptionId, acknowledged, clockTime(this.clock()));
      if (next !== record) tx.set(ref, next);
      return next;
    });
  }
  async observeInputDelivery(ownerUid: string, requestId: string) {
    return this.db.runTransaction(async tx => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const doc = await tx.get(this.db.doc(`executionInputDeliveries/${a.dispatchId}`));
      const record = inputDeliverySchema.parse(doc.data());
      if (record.ownerUid !== ownerUid || record.requestId !== requestId || record.attemptId !== a.attemptId ||
          record.dispatchId !== a.dispatchId || record.policyHash !== a.policyHash || record.providerId !== s.money.providerId)
        throw Error("INVALID_INPUT_DELIVERY_BINDING");
      return record;
    });
  }
  async markUnknown(ownerUid: string, requestId: string) {
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId);
      if (["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(s.job.state)) return publicJob(s.job);
      const now = clockTime(this.clock());
      const next = storedExecutionJob(transitionJob(s.job, "UNKNOWN", now), ownerUid, requestId);
      const money = planOwnedMoneyUnknown(s.money, now);
      tx.set(s.r.job, next); tx.set(s.r.money, money); return publicJob(next);
    });
  }
  async commitResult(ownerUid: string, requestId: string, handle: ProofHandle) {
    const proof = this.proofs.read(handle);
    if (proof.kind !== "CERTIFICATE") throw Error("CERTIFICATE_REQUIRED");
    const retained = await this.retain(ownerUid, requestId, handle), certificate = certificateSchema.parse(proof.data);
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const submissionRef = this.db.doc(`users/${ownerUid}/submissions/${requestId}`);
      const progressRef = this.db.doc(`users/${ownerUid}/verifiedProgress/${s.job.binding.problemRevision}`);
      const [result, evidence, outcome, integrity, qualification, submission, progress, quota, day] = await Promise.all([
        tx.get(s.r.result), tx.get(this.db.doc(`executionProofs/${retained}`)),
        tx.get(this.db.doc(`executionProofs/${certificate.outcomeHash}`)),
        tx.get(this.db.doc("executionResultIntegrity/current")), tx.get(this.db.doc(`executionQualifications/${a.policy.qualificationId}`)),
        tx.get(submissionRef), tx.get(progressRef), tx.get(s.r.quota), tx.get(s.r.quota.collection("days").doc(s.job.quotaDay)),
      ]);
      this.requireRetained(evidence.data(), "CERTIFICATE", certificate);
      const outcomeRecord = z.object({ format: z.literal("v1"), coordinationOwner: z.literal(ATOMIC_COORDINATION_OWNER),
        kind: z.literal("OUTCOME"), data: outcomeSchema }).strict().parse(outcome.data());
      const storedOutcome = outcomeRecord.data; assertAssociation(storedOutcome, a);
      if (storedOutcome.kind === "AUTHENTICATED_PHASE_FAILURE" && storedOutcome.origin === "PROVIDER_FINAL_NONCREATION") {
        const noncreation = await tx.get(this.db.doc(`executionProofs/${storedOutcome.noncreationCostHash!}`));
        const costRecord = z.object({ format: z.literal("v1"), coordinationOwner: z.literal(ATOMIC_COORDINATION_OWNER),
          kind: z.literal("COST"), data: costSchema }).strict().parse(noncreation.data());
        assertAssociation(costRecord.data, a);
        if (costRecord.data.kind !== "NOT_CREATED_FINAL" || costRecord.data.originalMonth !== a.originMonth ||
            metadataHash({ kind: "COST", data: costRecord.data }) !== storedOutcome.noncreationCostHash ||
            s.money.state !== "SETTLED" || s.money.settlementKind !== "NOT_CREATED_FINAL" ||
            s.money.settlementEvidenceHash !== storedOutcome.noncreationCostHash) throw Error("NONCREATION_PROOF_MISMATCH");
      }
      if (metadataHash({ kind: "OUTCOME", data: storedOutcome }) !== certificate.outcomeHash || a.gateState !== "CONSUMED" ||
          s.money.providerId !== storedOutcome.providerId || certificate.attemptId !== a.attemptId ||
          certificate.dispatchId !== a.dispatchId || certificate.policyHash !== a.policyHash || certificate.sourceHash !== a.policy.binding.sourceHash ||
          certificate.suiteDigest !== a.policy.suiteDigest || certificate.runtimeRevision !== a.policy.binding.runtimeRevision ||
          certificate.imageId !== a.policy.imageId || certificate.comparisonRevision !== a.policy.comparisonRevision ||
          certificate.graderRevision !== a.policy.graderRevision || certificate.entrypointHash !== a.policy.entrypointHash || certificate.harnessHash !== a.policy.harnessHash ||
          certificate.protocolHash !== a.policy.protocolHash || certificate.dispatchAuthorizedAtMs !== a.consumedAtMs ||
          metadataHash(certificate.native ?? null) !== metadataHash(a.policy.native ?? null) || metadataHash(certificate.vercel??null)!==metadataHash(a.policy.vercel??null)) throw Error("CERTIFICATE_BINDING_MISMATCH");
      if (result.exists) {
        if (metadataHash(result.data()) !== metadataHash({ format: "v1", certificateHash: retained, certificate }))
          throw Error("CONFLICTING_RESULT");
        return { status: "COMMITTED" as const, job: publicJob(s.job), replay: true };
      }
      if (["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(s.job.state)) throw Error("TERMINAL_RESULT_CONFLICT");
      try { requireOwnedResultIntegrity(certificate, a, integrity.data(), qualification.data()); }
      catch { return { status: "QUARANTINED" as const, job: publicJob(s.job), replay: false }; }
      const active = requireActive(quota.data(), day.data()), now = clockTime(this.clock());
      const planned = planOwnedTerminal(s.job, certificate.result, now);
      if (planned.submission && submission.exists) throw Error("LEGACY_SUBMISSION_CONFLICT");
      tx.create(s.r.result, { format: "v1", certificateHash: retained, certificate });
      tx.set(s.r.job, planned.job); tx.set(s.r.quota, { active: active - 1 }, { merge: true });
      if (planned.submission) tx.create(submissionRef, { ...planned.submission, createdDate: FieldValue.serverTimestamp() });
      if (planned.progress && !progress.exists) tx.create(progressRef, planned.progress);
      return { status: "COMMITTED" as const, job: publicJob(planned.job), replay: false };
    });
  }
  async settleFinalCost(ownerUid: string, requestId: string, handle: ProofHandle) {
    const proof = this.proofs.read(handle);
    if (proof.kind !== "COST") throw Error("FINAL_COST_REQUIRED");
    const retained = await this.retain(ownerUid, requestId, handle), cost = costSchema.parse(proof.data);
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const monthRef = this.db.doc(`executionBudgetMonths/${a.originMonth}`), liabilitiesRef = this.db.doc("executionLiabilities/runner-main");
      const admissionRef = this.db.doc("executionAdmissionControl/runner-main");
      const [evidence, monthDoc, liabilitiesDoc, admissionDoc] = await Promise.all([
        tx.get(this.db.doc(`executionProofs/${retained}`)), tx.get(monthRef), tx.get(liabilitiesRef), tx.get(admissionRef),
      ]);
      this.requireRetained(evidence.data(), "COST", cost); assertAssociation(cost, a);
      if (cost.originalMonth !== a.originMonth || (a.gateState !== "CONSUMED" &&
          !(a.gateState === "ABORTED_BEFORE_IO" && cost.kind === "NOT_CREATED_FINAL"))) throw Error("COST_ATTEMPT_MISMATCH");
      const admission = admissionSchema.parse(admissionDoc.data()), l = liabilitiesSchema.parse(liabilitiesDoc.data());
      const now = clockTime(this.clock());
      const planned = planOwnedSettlement(s.money, monthDoc.data(), { actualGrossMicroUsd: cost.actualGrossMicroUsd,
        kind: cost.kind, evidenceHash: retained, ...(cost.providerId ? { providerId: cost.providerId } : {}) }, now);
      if (planned.replay) return { replay: true, overrun: admission.overrunLatched };
      const allocationReview = a.originMonth < new Date(now).toISOString().slice(0, 7) || cost.allocationPeriods.some((m) => m !== a.originMonth);
      const nextLiabilities = changeLiability(l, a.liabilityGenerationHash, a.originMonth, a.reservedMicroUsd, -1, allocationReview);
      const incidentPath = `executionCostIncidents/${a.dispatchId}`;
      const incidentRef = this.db.doc(incidentPath);
      const incident = planned.overrun && !admission.overrunLatched ? await tx.get(incidentRef) : null;
      if (incident?.exists) throw Error("CONFLICTING_OVERRUN_INCIDENT");
      // Read admission even without overrun: races with admission/consume retry this owning transaction.
      tx.set(s.r.money, planned.reservation); tx.set(monthRef, planned.month); tx.set(liabilitiesRef, nextLiabilities);
      if (planned.overrun && !admission.overrunLatched) {
        tx.create(incidentRef, { format: "v1", attemptId: a.attemptId, proofHash: retained,
          reservedMicroUsd: a.reservedMicroUsd, actualGrossMicroUsd: cost.actualGrossMicroUsd, recordedAtMs: now });
        tx.set(admissionRef, admissionSchema.parse({ ...admission, revision: admission.revision + 1,
          overrunLatched: true, firstOverrunIncidentRef: incidentPath }));
      }
      return { replay: false, overrun: planned.overrun };
    });
  }
  async abortUnconsumed(ownerUid: string, requestId: string,
    reason: "PERMIT_LOST" | "LOCAL_AUTHORITY_DENIED" | "LOCAL_PREPARATION_FAILED") {
    z.enum(["PERMIT_LOST", "LOCAL_AUTHORITY_DENIED", "LOCAL_PREPARATION_FAILED"]).parse(reason);
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId), a = s.attempt!;
      const fenceRef = this.db.doc(`executionLocalFences/${a.dispatchId}`);
      const [existing, quota, day, monthDoc, liabilityDoc] = await Promise.all([tx.get(fenceRef), tx.get(s.r.quota),
        tx.get(s.r.quota.collection("days").doc(s.job.quotaDay)),
        tx.get(this.db.doc(`executionBudgetMonths/${a.originMonth}`)), tx.get(this.db.doc("executionLiabilities/runner-main")),
      ]);
      if (a.gateState === "ABORTED_BEFORE_IO") {
        const f = localFenceSchema.parse(existing.data());
        if (!existing.exists || metadataHash(f) !== a.localFenceHash || s.job.state !== "FAILED_INFRA" ||
            f.attemptId !== a.attemptId || f.dispatchId !== a.dispatchId || f.ownerUid !== ownerUid || f.requestId !== requestId ||
            f.permitSecretHash !== a.permitSecretHash || f.sourceHash !== a.policy.binding.sourceHash || f.policyHash !== a.policyHash ||
            metadataHash(f.target) !== metadataHash(a.policy.target)) throw Error("INVALID_LOCAL_FENCE");
        return { replay: true, settledZero: f.knownZero && s.money.state === "SETTLED" && s.money.finalCostMicroUsd === 0 &&
          s.money.settlementEvidenceHash === a.localFenceHash, job: publicJob(s.job) };
      }
      if (a.gateState !== "UNCONSUMED" || a.consumeStarted || s.money.providerId || s.money.state === "SETTLED" ||
          !["DISPATCHING", "UNKNOWN"].includes(s.job.state)) throw Error("LOCAL_ABORT_NOT_PROVEN");
      if (existing.exists) throw Error("CONFLICTING_LOCAL_FENCE");
      const active = requireActive(quota.data(), day.data()), now = clockTime(this.clock());
      const zero = this.zeroPreIoProfiles.has(a.policy.preIoProfileHash);
      const fence = localFenceSchema.parse({ format: "v1", origin: "LOCAL_FENCED_NONCREATION", coordinationOwner: ATOMIC_COORDINATION_OWNER,
        ownerUid, requestId, attemptId: a.attemptId, dispatchId: a.dispatchId, sourceHash: a.policy.binding.sourceHash,
        policyHash: a.policyHash, target: a.policy.target,
        permitSecretHash: a.permitSecretHash, preIoProfileHash: a.policy.preIoProfileHash, reason,
        originalMonth: a.originMonth, fencedAtMs: now, knownZero: zero });
      const fenceHash = metadataHash(fence);
      const nextAttempt = parseOwnedAttempt({ ...a, gateState: "ABORTED_BEFORE_IO", gateRevision: 1, localFenceHash: fenceHash });
      const nextJob = storedExecutionJob(transitionJob(s.job, "FAILED_INFRA", now), ownerUid, requestId);
      // Strictly validate liability membership/generation even when financial hold must remain.
      const l = liabilitiesSchema.parse(liabilityDoc.data()), m = budgetMonthSchema.parse(monthDoc.data());
      const exposure = l.openByOriginMonth[a.originMonth];
      if (l.generationHash !== a.liabilityGenerationHash || !exposure || exposure.openCount < 1 ||
          exposure.heldMicroUsd < a.reservedMicroUsd || m.month !== a.originMonth || m.heldMicroUsd < a.reservedMicroUsd)
        throw Error("INVALID_DISPATCH_HOLD");
      const settlement = zero ? planOwnedSettlement(s.money, m, { actualGrossMicroUsd: 0,
        evidenceHash: fenceHash, kind: "NOT_CREATED_FINAL" }, now) : null;
      const nextLiabilities = zero ? changeLiability(l, a.liabilityGenerationHash, a.originMonth, a.reservedMicroUsd, -1) : l;
      let capacityRelease: {ref:ReturnType<Firestore["doc"]>;slot:ReturnType<typeof vercelCapacitySlotSchema.parse>}|undefined;
      if(a.policy.vercel){
        const binding=vercelCapacityBindingSchema.extend({slot:z.union([z.literal(0),z.literal(1)]),generation:z.number().int().positive()})
          .parse((await tx.get(this.db.doc(`executionVercelCapacityBindings/${a.dispatchId}`))).data());
        const ref=this.db.doc(`executionGlobalSlots/${binding.providerScopeHash}--${binding.slot}`),slot=(await tx.get(ref)).data();
        if(binding.attemptId!==a.attemptId||binding.dispatchId!==a.dispatchId||binding.ownerUid!==ownerUid||binding.requestId!==requestId||
          binding.providerScopeHash!==a.policy.vercel.providerScopeHash||binding.policyHash!==a.policyHash)throw Error("INVALID_VERCEL_ABORT_CAPACITY");
        const association={providerScopeHash:binding.providerScopeHash,dispatchId:binding.dispatchId,attemptId:binding.attemptId,
          requestId:binding.requestId,ownerUid:binding.ownerUid,policyHash:binding.policyHash};
        capacityRelease={ref,slot:planVercelCapacityRelease(slot,association,binding.generation,fenceHash,now).slot};
      }
      tx.create(fenceRef, fence); tx.set(s.r.attempt, nextAttempt); tx.set(s.r.job, nextJob);
      if(capacityRelease)tx.set(capacityRelease.ref,capacityRelease.slot);
      tx.set(s.r.quota, { active: active - 1 }, { merge: true });
      if (settlement) {
        tx.set(s.r.money, settlement.reservation); tx.set(this.db.doc(`executionBudgetMonths/${a.originMonth}`), settlement.month);
        tx.set(this.db.doc("executionLiabilities/runner-main"), nextLiabilities);
      } else tx.set(s.r.money, planOwnedMoneyUnknown(s.money, now));
      return { replay: false, settledZero: zero, job: publicJob(nextJob) };
    });
  }
  async recordCancelIntent(ownerUid: string, requestId: string) {
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId), previous = await tx.get(s.r.cancel);
      if (["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(s.job.state)) return publicJob(s.job);
      if (!previous.exists) tx.create(s.r.cancel, { format: "v1", attemptId: s.attempt!.attemptId,
        requestedAtMs: clockTime(this.clock()), reason: "OWNER_CANCEL" });
      else {
        const intent = z.object({ format: z.literal("v1"), attemptId: z.string().uuid(), requestedAtMs: z.number().int().positive(),
          reason: z.literal("OWNER_CANCEL") }).strict().parse(previous.data());
        if (intent.attemptId !== s.attempt!.attemptId) throw Error("FOREIGN_CANCEL_INTENT");
      }
      return publicJob(s.job);
    });
  }
  async acquireReadLease(ownerUid: string, requestId: string, leaseId: string, ttlMs: number) {
    z.string().uuid().parse(leaseId); z.number().int().min(1).max(30_000).parse(ttlMs);
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId), leaseRef = this.db.doc(`executionReadLeases/${s.r.dispatchId}`);
      const existing = await tx.get(leaseRef), now = clockTime(this.clock());
      if (existing.exists) {
        const l = z.object({ format: z.literal("v1"), attemptId: z.string().uuid(), leaseId: z.string().uuid(), expiresAtMs: z.number().int().positive() }).strict().parse(existing.data());
        if (l.attemptId !== s.attempt!.attemptId) throw Error("FOREIGN_READ_LEASE");
        if (l.expiresAtMs > now && l.leaseId !== leaseId) return false;
      }
      tx.set(leaseRef, { format: "v1", attemptId: s.attempt!.attemptId, leaseId, expiresAtMs: clockTime(now + ttlMs) });
      return true;
    });
  }
  async releaseReadLease(ownerUid:string,requestId:string,leaseId:string){
    z.string().uuid().parse(leaseId);
    return this.db.runTransaction(async tx=>{
      const s=await this.owned(tx,ownerUid,requestId),ref=this.db.doc(`executionReadLeases/${s.r.dispatchId}`),doc=await tx.get(ref);
      if(!doc.exists)return false;
      const lease=z.object({format:z.literal("v1"),attemptId:z.string().uuid(),leaseId:z.string().uuid(),expiresAtMs:z.number().int().positive()}).strict().parse(doc.data());
      if(lease.attemptId!==s.attempt!.attemptId||lease.leaseId!==leaseId)return false;
      const at=clockTime(this.clock());
      if(lease.expiresAtMs<=at)return true;
      tx.set(ref,{...lease,expiresAtMs:at});return true;
    });
  }
}

declare const permitBrand: unique symbol;
export type DispatchPermit = { readonly [permitBrand]: true };
type PermitIdentity = { ownerUid: string; requestId: string; attemptId: string; secretHash: string };
