import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { executionBindingSchema } from "../../../packages/contracts/src/execution";
import type { ExecutionJob } from "../../../packages/domain/src/execution-job";
import { coordinationOwnerSchema, requireAtomicOwnership, requireStandaloneOwnership, type ExecutionOwnership } from "./ownership";
import { vercelTargetSchema, vercelProviderScopeHash } from "./vercel-identity";

// Gross USD, integer millionths. Credits are not treated as extra budget.
const money = z.number().int().min(0).max(1_000_000_000_000);
const time = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const owner = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const receiptId = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const billingMonth = z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/);
const combinedAuthoritySchema = z.object({
  format: z.literal("combined-runner-budget-v1"),
  target: vercelTargetSchema,
  providerScopeHash: digest,
  limitMicroUsd: z.literal(100_000_000),
  qualificationLimitMicroUsd: money.max(10_000_000),
  // Gross obligations, including tax. Included credits do not create headroom.
  planExpenseMicroUsd: money,
  planExpenseEvidenceHash: digest,
  legacyCarryMicroUsd: money,
  legacyCarryEvidenceHash: digest,
  legacyCarryState: z.literal("RESERVED_UNRECONCILED"),
  legacyCoverage: z.literal("BOUNDED_COMPLETE"),
  otherExternalExposureMicroUsd: money,
  externalExposureEvidenceHash: digest,
}).strict();
const authoritySchema = z
  .object({
    workspace: z.literal("hunpeo97"),
    environment: z.literal("main"),
    enabled: z.boolean(),
    revision: digest,
    billingMonth,
    verifiedAtMs: time,
    expiresAtMs: time,
    totalUsageLimitMicroUsd: money.max(100_000_000),
    netSpendLimitMicroUsd: money.max(100_000_000),
    ledgerLimitMicroUsd: money.max(100_000_000),
    // Conservatively include untracked/shared-provider usage; never subtract credits.
    untrackedUsageMicroUsd: money,
    combined: combinedAuthoritySchema.optional(),
  })
  .strict().superRefine((a, ctx) => {
    if (!a.combined) {
      if (Math.max(a.totalUsageLimitMicroUsd, a.netSpendLimitMicroUsd, a.ledgerLimitMicroUsd) > 80_000_000)
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: "COMBINED_AUTHORITY_REQUIRED" });
      return;
    }
    const external = a.combined.planExpenseMicroUsd + a.combined.legacyCarryMicroUsd + a.combined.otherExternalExposureMicroUsd;
    if (!Number.isSafeInteger(external) || external !== a.untrackedUsageMicroUsd)
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "COMBINED_EXTERNAL_OBLIGATION_MISMATCH" });
    if (a.combined.providerScopeHash !== vercelProviderScopeHash(a.combined.target))
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "COMBINED_PROVIDER_SCOPE_MISMATCH" });
  });
export type BudgetAuthority = z.infer<typeof authoritySchema>;
export function requireBudgetProviderScope(authority: BudgetAuthority, scopeHash: string | undefined) {
  if (scopeHash !== undefined && authority.combined?.providerScopeHash !== scopeHash)
    throw Error("BUDGET_PROVIDER_SCOPE_MISMATCH");
  if (scopeHash === undefined && authority.combined !== undefined)
    throw Error("BUDGET_PROVIDER_SCOPE_MISMATCH");
}
const monthSchema = z
  .object({
    month: billingMonth,
    heldMicroUsd: money,
    spentMicroUsd: money,
    revision: z.number().int().min(0).max(1_000_000_000),
    // Initialized by a reviewed operator reconciliation, never automatically as zero.
    initializationEvidenceHash: digest,
  })
  .strict();
export type BudgetMonth = z.infer<typeof monthSchema>;
const reservationSchema = z
  .object({
    coordinationOwner: coordinationOwnerSchema,
    dispatchId: digest,
    fingerprint: digest,
    payloadHash: digest,
    ownerUid: owner,
    requestId: z.string().uuid(),
    binding: executionBindingSchema,
    month: monthSchema.shape.month,
    amountMicroUsd: money.positive().max(80_000_000),
    state: z.enum([
      "RESERVED",
      "DISPATCHING",
      "UNKNOWN",
      "RECEIPTED",
      "SETTLED",
      "CANCELLED",
    ]),
    createdAtMs: time,
    changedAtMs: time,
    authorityRevision: digest,
    providerId: receiptId.optional(),
    providerScopeHash: digest.optional(),
    finalCostMicroUsd: money.optional(),
    settlementEvidenceHash: digest.optional(),
    settlementKind: z.enum(["CREATED_FINAL", "NOT_CREATED_FINAL"]).optional(),
  })
  .strict()
  .superRefine((r, context) => {
    const validDate =
      Number.isFinite(new Date(r.createdAtMs).getTime()) &&
      Number.isFinite(new Date(r.changedAtMs).getTime());
    const settled = r.state === "SETTLED";
    const hasSettlement = [
      r.finalCostMicroUsd,
      r.settlementEvidenceHash,
      r.settlementKind,
    ].some((value) => value !== undefined);
    const completeSettlement = [
      r.finalCostMicroUsd,
      r.settlementEvidenceHash,
      r.settlementKind,
    ].every((value) => value !== undefined);
    const mustHaveReceipt =
      r.state === "RECEIPTED" ||
      (settled && r.settlementKind === "CREATED_FINAL");
    if (
      (r.providerId !== undefined && r.providerScopeHash === undefined && !/^sb-[a-zA-Z0-9_-]{8,100}$/.test(r.providerId)) ||
      !validDate ||
      r.changedAtMs < r.createdAtMs ||
      (validDate &&
        new Date(r.createdAtMs).toISOString().slice(0, 7) !== r.month) ||
      r.dispatchId !== budgetDispatchId(r) ||
      r.fingerprint !== reservationFingerprint(r) ||
      !!r.providerId !== mustHaveReceipt ||
      (settled ? !completeSettlement : hasSettlement)
    )
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: "INVALID_MONEY_RESERVATION",
      });
  });
export type MoneyReservation = z.infer<typeof reservationSchema>;
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
export function reservationFingerprint(r: ExecutionOwnership & {
  payloadHash: string;
  binding: ExecutionJob["binding"];
  month: string;
  createdAtMs: number;
  amountMicroUsd: number;
  providerScopeHash?:string;
}) {
  const coordinationOwner = coordinationOwnerSchema.parse(r.coordinationOwner);
  const identity = [r.payloadHash, r.binding, r.month, r.createdAtMs, r.amountMicroUsd];
  // Preserve exact legacy five-element bytes; new ownership is bound only when present.
  if (coordinationOwner !== undefined) identity.push(coordinationOwner);
  if(r.providerScopeHash!==undefined)identity.push(digest.parse(r.providerScopeHash));
  return hash(
    JSON.stringify(identity),
  );
}
function effectiveLimit(a: BudgetAuthority) {
  // Until credit allocation is independently qualified, gross reservations also fit the net cap.
  return Math.min(
    a.ledgerLimitMicroUsd,
    a.totalUsageLimitMicroUsd,
    a.netSpendLimitMicroUsd,
  );
}

function total(...values: number[]) {
  const result = values.reduce((a, b) => a + b, 0);
  if (!Number.isSafeInteger(result) || result < 0)
    throw Error("INVALID_BUDGET_TOTAL");
  return result;
}
export function currentBudgetAuthority(raw: unknown, now: number) {
  const a = authoritySchema.parse(raw);
  if (
    !Number.isSafeInteger(now) ||
    !a.enabled ||
    a.verifiedAtMs > now ||
    a.expiresAtMs <= now ||
    a.expiresAtMs <= a.verifiedAtMs ||
    a.expiresAtMs - a.verifiedAtMs > 7_200_000 ||
    a.ledgerLimitMicroUsd < 1 ||
    a.totalUsageLimitMicroUsd < 1 ||
    a.netSpendLimitMicroUsd < 1 ||
    a.ledgerLimitMicroUsd > a.totalUsageLimitMicroUsd ||
    a.billingMonth !== new Date(now).toISOString().slice(0, 7)
  )
    throw Error("BUDGET_AUTHORITY_UNAVAILABLE");
  return a;
}
export function admitBudget(
  rawMonth: unknown,
  a: BudgetAuthority,
  amount: number,
  now: number,
) {
  const authority = currentBudgetAuthority(a, now);
  const month = monthSchema.parse(rawMonth);
  money.positive().max(80_000_000).parse(amount);
  if (month.month !== new Date(now).toISOString().slice(0, 7))
    throw Error("WRONG_BUDGET_MONTH");
  if (
    total(
      month.heldMicroUsd,
      month.spentMicroUsd,
      authority.untrackedUsageMicroUsd,
      amount,
    ) > effectiveLimit(authority)
  )
    throw Error("MONTHLY_BUDGET_EXCEEDED");
  return monthSchema.parse({
    ...month,
    heldMicroUsd: total(month.heldMicroUsd, amount),
    revision: month.revision + 1,
  });
}
export function settleBudget(
  rawMonth: unknown,
  reserved: number,
  finalCost: number,
) {
  const month = monthSchema.parse(rawMonth);
  money.positive().parse(reserved);
  money.parse(finalCost);
  if (month.heldMicroUsd < reserved) throw Error("INVALID_BUDGET_HOLD");
  // An actual overrun is recorded, never discarded to make the budget look healthy.
  return monthSchema.parse({
    ...month,
    heldMicroUsd: month.heldMicroUsd - reserved,
    spentMicroUsd: total(month.spentMicroUsd, finalCost),
    revision: month.revision + 1,
  });
}

export function budgetDispatchId(
  job: Pick<ExecutionJob, "ownerUid" | "requestId">,
) {
  owner.parse(job.ownerUid);
  z.string().uuid().parse(job.requestId);
  return hash(JSON.stringify([job.ownerUid, job.requestId]));
}

// Shared strict readers for the dormant atomic coordinator; no new HTTP boundary.
export { monthSchema as budgetMonthSchema, reservationSchema as moneyReservationSchema };

/** Pure claim rule, reused by independent legacy and joint coordinator transactions. */
export function claimMoneyReservation(
  rawReservation: unknown,
  rawMonth: unknown,
  rawAuthority: unknown,
  now: number,
): MoneyReservation {
  const current = reservationSchema.parse(rawReservation);
  if (current.state !== "RESERVED") throw Error("INVALID_BUDGET_TRANSITION");
  const month = monthSchema.parse(rawMonth);
  time.parse(now);
  const authority = currentBudgetAuthority(rawAuthority, now);
  if (
    current.month !== new Date(now).toISOString().slice(0, 7) ||
    month.month !== current.month ||
    month.heldMicroUsd < current.amountMicroUsd ||
    now < current.changedAtMs ||
    total(month.heldMicroUsd, month.spentMicroUsd, authority.untrackedUsageMicroUsd) >
      effectiveLimit(authority)
  ) throw Error("BUDGET_AUTHORITY_UNAVAILABLE");
  return reservationSchema.parse({
    ...current,
    state: "DISPATCHING",
    changedAtMs: now,
    authorityRevision: authority.revision,
  });
}

/** Dormant trusted service; no callable export. No provider or financial I/O inside transactions.
 * Before activation, initialize each month and import every outstanding hold, including the
 * original qualification UNKNOWN. The current42USD hold is NOT erased/imported by this code.
 */
export class ExecutionMoneyLedger {
  constructor(
    private db: Firestore,
    private clock: () => number = Date.now,
  ) {}
  private ref(dispatchId: string) {
    digest.parse(dispatchId);
    return this.db.doc(`executionBudgetDispatches/${dispatchId}`);
  }
  private monthRef(month: string) {
    monthSchema.shape.month.parse(month);
    return this.db.doc(`executionBudgetMonths/${month}`);
  }
  private authorityRef() {
    return this.db.doc("executionBudgetAuthority/runner-main");
  }
  async reserve(job: ExecutionJob, amountMicroUsd: number) {
    requireStandaloneOwnership(job);
    const now = this.clock();
    time.parse(now);
    time.parse(job.createdAtMs);
    if (job.state !== "PREPARED" || job.createdAtMs > now)
      throw Error("INVALID_BUDGET_JOB");
    const month = new Date(job.createdAtMs).toISOString().slice(0, 7);
    if (month !== new Date(now).toISOString().slice(0, 7))
      throw Error("WRONG_BUDGET_MONTH");
    const dispatchId = budgetDispatchId(job);
    const binding = executionBindingSchema.parse(job.binding);
    digest.parse(job.payloadHash);
    money.positive().max(80_000_000).parse(amountMicroUsd);
    const fingerprint = reservationFingerprint({
      payloadHash: job.payloadHash,
      binding,
      month,
      createdAtMs: job.createdAtMs,
      amountMicroUsd,
    });
    const ref = this.ref(dispatchId),
      monthRef = this.monthRef(month);
    return this.db.runTransaction(async (tx) => {
      const [existing, monthDoc, authorityDoc] = await Promise.all([
        tx.get(ref),
        tx.get(monthRef),
        tx.get(this.authorityRef()),
      ]);
      if (existing.exists) {
        const previous = reservationSchema.parse(existing.data());
        requireStandaloneOwnership(previous);
        if (
          previous.fingerprint !== fingerprint ||
          previous.dispatchId !== dispatchId ||
          previous.ownerUid !== job.ownerUid ||
          previous.requestId !== job.requestId
        )
          throw Error("BUDGET_REQUEST_CONFLICT");
        return previous;
      }
      if (!monthDoc.exists) throw Error("BUDGET_NOT_INITIALIZED");
      const attemptNow = this.clock();
      time.parse(attemptNow);
      if (
        job.createdAtMs > attemptNow ||
        month !== new Date(attemptNow).toISOString().slice(0, 7)
      )
        throw Error("WRONG_BUDGET_MONTH");
      const authority = currentBudgetAuthority(authorityDoc.data(), attemptNow);
      const nextMonth = admitBudget(
        monthDoc.data(),
        authority,
        amountMicroUsd,
        attemptNow,
      );
      const next = reservationSchema.parse({
        dispatchId,
        fingerprint,
        payloadHash: job.payloadHash,
        ownerUid: job.ownerUid,
        requestId: job.requestId,
        binding,
        month,
        amountMicroUsd,
        state: "RESERVED",
        createdAtMs: job.createdAtMs,
        changedAtMs: attemptNow,
        authorityRevision: authority.revision,
      });
      tx.create(ref, next);
      tx.set(monthRef, nextMonth);
      return next;
    });
  }
  async claim(dispatchId: string) {
    const ref = this.ref(dispatchId);
    return this.db.runTransaction(async (tx) => {
      const [doc, authorityDoc] = await Promise.all([
        tx.get(ref),
        tx.get(this.authorityRef()),
      ]);
      if (!doc.exists) throw Error("BUDGET_NOT_FOUND");
      const current = reservationSchema.parse(doc.data());
      requireStandaloneOwnership(current);
      if (current.dispatchId !== dispatchId) throw Error("BUDGET_ID_MISMATCH");
      if (current.state !== "RESERVED") return false;
      const monthDoc = await tx.get(this.monthRef(current.month));
      const now = this.clock();
      tx.set(ref, claimMoneyReservation(current, monthDoc.data(), authorityDoc.data(), now));
      return true;
    });
  }
  async markUnknown(dispatchId: string) {
    return this.record(dispatchId, (current) => {
      if (current.state === "UNKNOWN") return current;
      if (current.state !== "DISPATCHING")
        throw Error("INVALID_BUDGET_TRANSITION");
      return { ...current, state: "UNKNOWN" };
    });
  }
  async recordReceipt(dispatchId: string, providerId: string) {
    receiptId.parse(providerId);
    return this.record(dispatchId, (current) => {
      if (current.providerId) {
        if (current.providerId !== providerId)
          throw Error("CONFLICTING_PROVIDER_RECEIPT");
        return current;
      }
      if (!["DISPATCHING", "UNKNOWN"].includes(current.state))
        throw Error("INVALID_BUDGET_TRANSITION");
      return { ...current, state: "RECEIPTED", providerId };
    });
  }
  private async record(
    dispatchId: string,
    reduce: (r: MoneyReservation) => MoneyReservation,
  ) {
    const ref = this.ref(dispatchId);
    return this.db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw Error("BUDGET_NOT_FOUND");
      const now = this.clock();
      time.parse(now);
      const current = reservationSchema.parse(doc.data());
      requireStandaloneOwnership(current);
      if (current.dispatchId !== dispatchId || now < current.changedAtMs)
        throw Error("BUDGET_ID_TIME_MISMATCH");
      const next = reduce(current);
      if (next === current) return current;
      const checked = reservationSchema.parse({ ...next, changedAtMs: now });
      tx.set(ref, checked);
      return checked;
    });
  }
  /** Caller must verify authoritative FINAL outcome/cost outside this service, bind the
   * exact immutable receipt/request, and retain the proof addressed by evidenceHash.
   * Running-only NOT_FOUND, estimated/asynchronous usage and raw candidate output are not proof.
   * This internal method MUST NOT be exposed to learners or unauthenticated callbacks.
   */
  async settle(
    dispatchId: string,
    evidence: {
      kind: "CREATED_FINAL" | "NOT_CREATED_FINAL";
      evidenceHash: string;
      finalCostMicroUsd: number;
      providerId?: string;
    },
  ) {
    const checked = z
      .object({
        kind: z.enum(["CREATED_FINAL", "NOT_CREATED_FINAL"]),
        evidenceHash: digest,
        finalCostMicroUsd: money,
        providerId: receiptId.optional(),
      })
      .strict()
      .parse(evidence);
    const ref = this.ref(dispatchId);
    return this.db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw Error("BUDGET_NOT_FOUND");
      const now = this.clock();
      time.parse(now);
      const current = reservationSchema.parse(doc.data());
      requireStandaloneOwnership(current);
      if (current.dispatchId !== dispatchId || now < current.changedAtMs)
        throw Error("BUDGET_ID_TIME_MISMATCH");
      if (current.state === "SETTLED") {
        if (
          current.finalCostMicroUsd !== checked.finalCostMicroUsd ||
          current.settlementEvidenceHash !== checked.evidenceHash ||
          current.settlementKind !== checked.kind ||
          current.providerId !== checked.providerId
        )
          throw Error("CONFLICTING_SETTLEMENT");
        return current;
      }
      if (
        checked.kind === "CREATED_FINAL"
          ? current.state !== "RECEIPTED" ||
            !current.providerId ||
            current.providerId !== checked.providerId
          : current.state !== "UNKNOWN" ||
            !!current.providerId ||
            !!checked.providerId
      )
        throw Error("SETTLEMENT_OUTCOME_MISMATCH");
      const monthRef = this.monthRef(current.month),
        monthDoc = await tx.get(monthRef);
      const month = monthSchema.parse(monthDoc.data());
      if (month.month !== current.month) throw Error("WRONG_BUDGET_MONTH");
      const next = reservationSchema.parse({
        ...current,
        state: "SETTLED",
        changedAtMs: now,
        finalCostMicroUsd: checked.finalCostMicroUsd,
        settlementEvidenceHash: checked.evidenceHash,
        settlementKind: checked.kind,
      });
      tx.set(
        monthRef,
        settleBudget(month, current.amountMicroUsd, checked.finalCostMicroUsd),
      );
      tx.set(ref, next);
      return next;
    });
  }
  async cancelReserved(dispatchId: string) {
    const ref = this.ref(dispatchId);
    return this.db.runTransaction(async (tx) => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw Error("BUDGET_NOT_FOUND");
      const now = this.clock();
      time.parse(now);
      const current = reservationSchema.parse(doc.data());
      requireStandaloneOwnership(current);
      if (current.dispatchId !== dispatchId || now < current.changedAtMs)
        throw Error("BUDGET_ID_TIME_MISMATCH");
      if (current.state === "CANCELLED") return current;
      if (current.state !== "RESERVED")
        throw Error("UNKNOWN_BUDGET_MUST_RECONCILE");
      const monthRef = this.monthRef(current.month),
        monthDoc = await tx.get(monthRef);
      const month = monthSchema.parse(monthDoc.data());
      if (month.month !== current.month) throw Error("WRONG_BUDGET_MONTH");
      tx.set(monthRef, settleBudget(month, current.amountMicroUsd, 0));
      const next = reservationSchema.parse({
        ...current,
        state: "CANCELLED",
        changedAtMs: now,
      });
      tx.set(ref, next);
      return next;
    });
  }
}

/** Pure owned receipt/uncertainty transition; no database write or legacy guard bypass. */
export function planOwnedMoneyReceipt(raw: unknown, providerId: string, now: number): MoneyReservation {
  const r = reservationSchema.parse(raw); requireAtomicOwnership(r); time.parse(now);
  if (now < r.changedAtMs || !["DISPATCHING", "UNKNOWN", "RECEIPTED", "SETTLED"].includes(r.state))
    throw Error("INVALID_BUDGET_TRANSITION");
  if (r.providerId !== undefined) {
    if (r.providerId !== providerId) throw Error("CONFLICTING_PROVIDER_RECEIPT");
    return r;
  }
  if (r.state === "SETTLED") throw Error("CONFLICTING_PROVIDER_RECEIPT");
  return reservationSchema.parse({ ...r, providerId, state: "RECEIPTED", changedAtMs: now });
}
export function planOwnedMoneyUnknown(raw: unknown, now: number): MoneyReservation {
  const r = reservationSchema.parse(raw); requireAtomicOwnership(r); time.parse(now);
  if (now < r.changedAtMs) throw Error("INVALID_TIME");
  if (r.state === "RECEIPTED" || r.state === "SETTLED" || r.state === "UNKNOWN") return r;
  if (r.state !== "DISPATCHING") throw Error("INVALID_BUDGET_TRANSITION");
  return reservationSchema.parse({ ...r, state: "UNKNOWN", changedAtMs: now });
}
export function planOwnedSettlement(raw: unknown, rawMonth: unknown, cost: {
  actualGrossMicroUsd: number; evidenceHash: string; kind: "CREATED_FINAL" | "NOT_CREATED_FINAL";
  providerId?: string;
}, now: number) {
  const r = reservationSchema.parse(raw); requireAtomicOwnership(r); time.parse(now);
  const m = monthSchema.parse(rawMonth);
  if (m.month !== r.month) throw Error("WRONG_BUDGET_MONTH");
  if (r.state === "SETTLED") {
    if (r.finalCostMicroUsd !== cost.actualGrossMicroUsd || r.settlementEvidenceHash !== cost.evidenceHash ||
        r.settlementKind !== cost.kind || r.providerId !== cost.providerId) throw Error("CONFLICTING_FINAL_COST");
    return { replay: true as const, reservation: r, month: m, overrun: false };
  }
  if (!["DISPATCHING", "UNKNOWN", "RECEIPTED"].includes(r.state) || now < r.changedAtMs ||
      (r.providerId !== undefined && r.providerId !== cost.providerId)) throw Error("INVALID_BUDGET_TRANSITION");
  return { replay: false as const,
    month: settleBudget(m, r.amountMicroUsd, cost.actualGrossMicroUsd),
    reservation: reservationSchema.parse({ ...r, state: "SETTLED", changedAtMs: now,
      ...(cost.providerId === undefined ? {} : { providerId: cost.providerId }),
      finalCostMicroUsd: cost.actualGrossMicroUsd, settlementEvidenceHash: cost.evidenceHash, settlementKind: cost.kind }),
    overrun: cost.actualGrossMicroUsd > r.amountMicroUsd };
}
