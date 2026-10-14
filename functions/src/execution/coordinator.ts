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
  attemptSchema, metadataHash, assertAssociation, requireResultIntegrity,
  certificateSchema, receiptSchema, outcomeSchema, costSchema, localFenceSchema,
  ProofAuthority, type ProofHandle, type DispatchAttempt, type QualifiedDispatchPolicy,
} from "./proofs";
import { ATOMIC_COORDINATION_OWNER, requireAtomicOwnership } from "./ownership";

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

/** Internal preparation only: no provider, secrets, callable export, dispatcher or verdict. */
export class ExecutionCoordinator {
  private permits = new WeakMap<object, PermitIdentity>();
  constructor(private db: Firestore, private clock: () => number = Date.now,
    private proofs: ProofAuthority = new ProofAuthority(), private zeroPreIoProfiles: ReadonlySet<string> = new Set()) {
    this.zeroPreIoProfiles = new Set(z.array(z.string().regex(/^[a-f0-9]{64}$/)).parse([...zeroPreIoProfiles]));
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
        tx.get(this.db.doc("executionBudgetAuthority/modal-main")),
      ]);
      const controlDocs = qualified ? await Promise.all([
        tx.get(this.db.doc("executionAdmissionControl/modal-main")),
        tx.get(this.db.doc("executionLiabilities/modal-main")),
        tx.get(this.db.doc("executionLiabilityAuthority/modal-main")),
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
      if (nextLiability) tx.set(this.db.doc("executionLiabilities/modal-main"), nextLiability);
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
        tx.get(this.db.doc("executionBudgetAuthority/modal-main")),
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
      const liabilityDoc = payload.finalization ? await tx.get(this.db.doc("executionLiabilities/modal-main")) : null;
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
      if (nextLiability) tx.set(this.db.doc("executionLiabilities/modal-main"), nextLiability);
      // Preserve admitted daily-attempt count and immutable payload for audit/replay.
      return publicJob(nextJob);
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
    const job = storedExecutionJob(j.data(), ownerUid, requestId), payload = checkedPayload(p.data(), job);
    const money = checkedReservation(m.data(), job);
    if (!payload.finalization) throw Error("FINALIZATION_PROTOCOL_REQUIRED");
    const attempt = a.exists ? attemptSchema.parse(a.data()) : null;
    if (requireAttempt && !attempt) throw Error("NO_QUALIFIED_ATTEMPT");
    if (attempt) {
      requireAtomicOwnership(attempt, job, money);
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
  private async dispatchControls(tx: Transaction, policy: QualifiedDispatchPolicy, generation: string,
    member: { originMonth: string; reservedMicroUsd: number }) {
    const readAt = clockTime(this.clock()), current = new Date(readAt).toISOString().slice(0, 7);
    const paths = ["executionBudgetAuthority/modal-main", `executionBudgetMonths/${current}`,
      "executionAdmissionControl/modal-main", "executionLiabilities/modal-main", "executionLiabilityAuthority/modal-main",
      `executionQualifications/${policy.qualificationId}`];
    const docs = await Promise.all(paths.map((path) => tx.get(this.db.doc(path))));
    const now = clockTime(this.clock());
    if (now < readAt || new Date(now).toISOString().slice(0, 7) !== current) throw Error("ADMISSION_CLOCK_ROLLOVER");
    const raw = { authority: docs[0]!.data(), month: docs[1]!.data(), admission: docs[2]!.data(),
      liabilities: docs[3]!.data(), liabilityAuthority: docs[4]!.data() };
    const control = requirePaidAdmission(raw, now, generation);
    requireKnownOwnedLiability(control.liabilities, generation, member);
    requireQualification(docs[5]!.data(), policy, now, true);
    return { ...control, raw, qualification: docs[5]!.data(), now };
  }
  async claimQualified(ownerUid: string, requestId: string, rawPolicy: unknown): Promise<DispatchPermit | null> {
    const policy = qualifiedPolicySchema.parse(rawPolicy);
    const nonce = randomBytes(32).toString("hex"), secretHash = hash(nonce), attemptId = randomUUID();
    // Nonce is generated once outside the retry callback. Only the committed winner receives a handle.
    const identity = await this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, ownerUid, requestId, false);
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
      const attempt = attemptSchema.parse({ format: "v1", coordinationOwner: ATOMIC_COORDINATION_OWNER,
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
  private requirePermit(a: DispatchAttempt, identity: PermitIdentity) {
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
      tx.set(s.r.attempt, attemptSchema.parse({ ...a, consumeStarted: true }));
    });
  }
  async consumeGate(identity: PermitIdentity) {
    return this.db.runTransaction(async (tx) => {
      const s = await this.owned(tx, identity.ownerUid, identity.requestId), a = s.attempt!;
      this.requirePermit(a, identity);
      if (a.gateState !== "UNCONSUMED" || !a.consumeStarted || s.job.state !== "DISPATCHING") throw Error("GATE_ALREADY_USED");
      const c = await this.dispatchControls(tx, a.policy, a.liabilityGenerationHash, a);
      const [quota, day] = await Promise.all([tx.get(s.r.quota), tx.get(s.r.quota.collection("days").doc(s.job.quotaDay))]);
      requireActive(quota.data(), day.data());
      const now = clockTime(this.clock());
      requirePaidAdmission(c.raw, now, a.liabilityGenerationHash); requireQualification(c.qualification, a.policy, now, true);
      if (s.money.state !== "DISPATCHING" || s.money.month !== c.month.month || c.month.heldMicroUsd < a.reservedMicroUsd || now < a.claimedAtMs)
        throw Error("INVALID_DISPATCH_HOLD");
      const consumed = attemptSchema.parse({ ...a, gateState: "CONSUMED", gateRevision: 1, consumedAtMs: now });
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
      return { attempt: a, payload: s.payload, raw: c.raw, qualification: c.qualification, readAt: c.now };
    });
  }
  /** Last synchronous clock/authority check; controller invokes create immediately after this returns. */
  validatePreIo(fence: Awaited<ReturnType<ExecutionCoordinator["preIoFence"]>>) {
    const now = clockTime(this.clock());
    if (now < fence.readAt) throw Error("INVALID_TIME");
    requirePaidAdmission(fence.raw, now, fence.attempt.liabilityGenerationHash);
    requireKnownOwnedLiability(fence.raw.liabilities, fence.attempt.liabilityGenerationHash, fence.attempt);
    requireQualification(fence.qualification, fence.attempt.policy, now, true);
  }
  async inspect(ownerUid: string, requestId: string) {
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
      const next = planOwnedMoneyReceipt(s.money, receipt.providerId, clockTime(this.clock()));
      if (next !== s.money) tx.set(s.r.money, next);
      return publicJob(s.job);
    });
  }
  private requireRetained(raw: unknown, kind: string, data: unknown) {
    const record = z.object({ format: z.literal("v1"), coordinationOwner: z.literal(ATOMIC_COORDINATION_OWNER),
      kind: z.enum(["RECEIPT", "OUTCOME", "COST", "CERTIFICATE"]), data: z.unknown() }).strict().parse(raw);
    if (record.kind !== kind || metadataHash(record.data) !== metadataHash(data)) throw Error("RETAINED_PROOF_MISMATCH");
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
          certificate.dispatchId !== a.dispatchId || certificate.sourceHash !== a.policy.binding.sourceHash ||
          certificate.suiteDigest !== a.policy.suiteDigest || certificate.runtimeRevision !== a.policy.binding.runtimeRevision ||
          certificate.imageId !== a.policy.imageId || certificate.comparisonRevision !== a.policy.comparisonRevision ||
          certificate.graderRevision !== a.policy.graderRevision || certificate.entrypointHash !== a.policy.entrypointHash || certificate.harnessHash !== a.policy.harnessHash ||
          certificate.protocolHash !== a.policy.protocolHash || certificate.dispatchAuthorizedAtMs !== a.consumedAtMs ||
          metadataHash(certificate.native ?? null) !== metadataHash(a.policy.native ?? null)) throw Error("CERTIFICATE_BINDING_MISMATCH");
      if (result.exists) {
        if (metadataHash(result.data()) !== metadataHash({ format: "v1", certificateHash: retained, certificate }))
          throw Error("CONFLICTING_RESULT");
        return { status: "COMMITTED" as const, job: publicJob(s.job), replay: true };
      }
      if (["EVALUATED", "FAILED_INFRA", "CANCELLED"].includes(s.job.state)) throw Error("TERMINAL_RESULT_CONFLICT");
      try { requireResultIntegrity(certificate, a, integrity.data(), qualification.data()); }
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
      const monthRef = this.db.doc(`executionBudgetMonths/${a.originMonth}`), liabilitiesRef = this.db.doc("executionLiabilities/modal-main");
      const admissionRef = this.db.doc("executionAdmissionControl/modal-main");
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
        tx.get(this.db.doc(`executionBudgetMonths/${a.originMonth}`)), tx.get(this.db.doc("executionLiabilities/modal-main")),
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
      const nextAttempt = attemptSchema.parse({ ...a, gateState: "ABORTED_BEFORE_IO", gateRevision: 1, localFenceHash: fenceHash });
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
      tx.create(fenceRef, fence); tx.set(s.r.attempt, nextAttempt); tx.set(s.r.job, nextJob);
      tx.set(s.r.quota, { active: active - 1 }, { merge: true });
      if (settlement) {
        tx.set(s.r.money, settlement.reservation); tx.set(this.db.doc(`executionBudgetMonths/${a.originMonth}`), settlement.month);
        tx.set(this.db.doc("executionLiabilities/modal-main"), nextLiabilities);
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
}

declare const permitBrand: unique symbol;
export type DispatchPermit = { readonly [permitBrand]: true };
type PermitIdentity = { ownerUid: string; requestId: string; attemptId: string; secretHash: string };
