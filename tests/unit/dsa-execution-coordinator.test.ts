import { describe, expect, it } from "vitest";
import { createHash } from "node:crypto";
import { publicJob } from "../../packages/domain/src/execution-job";
import { coordinatorInput, executionClientFingerprint } from "../../functions/src/execution/coordinator";
import { admitExecutionQuota, executionIdentity, storedExecutionJob } from "../../functions/src/execution/ledger";
import { claimMoneyReservation, budgetDispatchId, reservationFingerprint, moneyReservationSchema, type BudgetAuthority } from "../../functions/src/execution/budget";
import { ATOMIC_COORDINATION_OWNER, requireAtomicOwnership, requireStandaloneOwnership } from "../../functions/src/execution/ownership";

const now = Date.UTC(2026, 9, 13, 12);
const input = {
  source: "not executed", language: "python" as const, mode: "submit" as const,
  problemRevision: "duplicate-check-v1" as const,
  requestId: "550e8400-e29b-41d4-a716-446655440000",
};
const policy = { problemRevision: input.problemRevision, language: input.language, testRevision: "tests-v1", runtimeRevision: "python-v1" };
const job = () => executionIdentity("learner-a", input, policy, now);
const authority: BudgetAuthority = {
  workspace: "hunpeo97", environment: "main", enabled: true, revision: "a".repeat(64),
  billingMonth: "2026-10", verifiedAtMs: now - 1000, expiresAtMs: now + 1000,
  totalUsageLimitMicroUsd: 42_000_000, netSpendLimitMicroUsd: 12_000_000,
  ledgerLimitMicroUsd: 42_000_000, untrackedUsageMicroUsd: 0,
};
const month = { month: "2026-10", heldMicroUsd: 10, spentMicroUsd: 0, revision: 1, initializationEvidenceHash: "b".repeat(64) };
function reservation() {
  const j = job();
  return {
    dispatchId: budgetDispatchId(j), fingerprint: reservationFingerprint({ ...j, month: "2026-10", amountMicroUsd: 10 }),
    payloadHash: j.payloadHash, ownerUid: j.ownerUid, requestId: j.requestId, binding: j.binding,
    month: "2026-10", amountMicroUsd: 10, state: "RESERVED", createdAtMs: now, changedAtMs: now,
    authorityRevision: authority.revision,
  };
}
describe("dormant coordinator pure admission (no learner code/provider)", () => {
  it("retains the actual live two-revision parser and rejects trusted fields", () => {
    expect(coordinatorInput(input)).toEqual(input);
    for (const patch of [{ problemRevision: "unqualified-v1" }, { verdict: "ACCEPTED" }, { ownerUid: "other" }, { testRevision: "forged" }, { customInput: "[]" }])
      expect(() => coordinatorInput({ ...input, ...patch })).toThrow();
  });
  it("enforces exact UTF8 boundaries without changing the legacy public schema", () => {
    expect(coordinatorInput({ ...input, source: "é".repeat(50_000) }).source.length).toBe(50_000);
    expect(() => coordinatorInput({ ...input, source: "é".repeat(50_001) })).toThrow("INVALID_EXECUTION_PAYLOAD");
    expect(coordinatorInput({ ...input, mode: "run", customInput: "x".repeat(262_144) }).customInput?.length).toBe(262_144);
    expect(() => coordinatorInput({ ...input, mode: "run", customInput: "é".repeat(131_073) })).toThrow("INVALID_EXECUTION_PAYLOAD");
    for (const source of ["\ud800", "\udfff", "x\ud800y"])
      expect(() => coordinatorInput({ ...input, source })).toThrow("INVALID_EXECUTION_PAYLOAD");
  });
  it("separates stable client replay from policy-bound execution identity", () => {
    const checked = coordinatorInput(input), a = executionClientFingerprint("learner-a", checked);
    expect(executionClientFingerprint("learner-a", { ...checked })).toBe(a);
    expect(executionIdentity("learner-a", checked, policy, now + 1).payloadHash).toBe(job().payloadHash);
    expect(executionIdentity("learner-a", checked, { ...policy, runtimeRevision: "python-v2" }, now).payloadHash).not.toBe(job().payloadHash);
    for (const next of [{ ...checked, source: "changed" }, { ...checked, mode: "run" as const }, { ...checked, language: "java" as const }])
      expect(executionClientFingerprint("learner-a", next)).not.toBe(a);
    expect(executionClientFingerprint("learner-b", checked)).not.toBe(a);
    expect(executionClientFingerprint("learner-a", { ...checked, mode: "run" })).not.toBe(
      executionClientFingerprint("learner-a", { ...checked, mode: "run", customInput: "" }));
  });
  it("strictly rejects corrupt stored state/binding/time and path identity", () => {
    const j = job();
    expect(storedExecutionJob(j, j.ownerUid, j.requestId)).toEqual(j);
    for (const patch of [{ state: "EVALUATED" }, { verdict: "ACCEPTED" }, { revision: 1 }, { quotaDay: "2026-02-30" },
      { createdAtMs: Number.MAX_SAFE_INTEGER }, { createdAtMs: 0.5 }, { changedAtMs: now - 1 }, { extra: true },
      { binding: { ...j.binding, sourceHash: "forged" } }])
      expect(() => storedExecutionJob({ ...j, ...patch }, j.ownerUid, j.requestId)).toThrow();
    expect(() => storedExecutionJob(j, "other", j.requestId)).toThrow("OWNER_MISMATCH");
  });
  it("does not treat a malformed existing quota as an empty counter", () => {
    expect(admitExecutionQuota(undefined, undefined, { daily: 2, concurrent: 1 })).toEqual({ active: 1, count: 1 });
    for (const bad of [{}, { active: -1 }, { active: 0.1 }, { active: "0" }])
      expect(() => admitExecutionQuota(bad, undefined, { daily: 2, concurrent: 1 })).toThrow("INVALID_QUOTA");
    expect(() => admitExecutionQuota({ active: 1 }, { count: 1 }, { daily: 2, concurrent: 1 })).toThrow("QUOTA_EXCEEDED");
  });
  it("reuses one money claim rule for expiry, lowered cap, month, hold and time", () => {
    expect(claimMoneyReservation(reservation(), month, authority, now).state).toBe("DISPATCHING");
    expect(() => claimMoneyReservation(reservation(), month, authority, now + 1000)).toThrow();
    expect(() => claimMoneyReservation(reservation(), month, { ...authority, enabled: false }, now)).toThrow();
    expect(() => claimMoneyReservation(reservation(), month, { ...authority, netSpendLimitMicroUsd: 9 }, now)).toThrow();
    expect(() => claimMoneyReservation(reservation(), { ...month, heldMicroUsd: 9 }, authority, now)).toThrow();
    expect(() => claimMoneyReservation(reservation(), { ...month, month: "2026-11" }, authority, now)).toThrow();
    expect(() => claimMoneyReservation(reservation(), month, authority, now - 1)).toThrow();
  });
  it("keeps legacy reservation fingerprint bytes while binding the new ownership marker", () => {
    const legacy = reservation();
    const expected = createHash("sha256").update(JSON.stringify([
      legacy.payloadHash, legacy.binding, legacy.month, legacy.createdAtMs, legacy.amountMicroUsd,
    ])).digest("hex");
    expect(reservationFingerprint(legacy)).toBe(expected);
    const owned = { ...legacy, coordinationOwner: ATOMIC_COORDINATION_OWNER };
    owned.fingerprint = reservationFingerprint(owned);
    expect(owned.fingerprint).not.toBe(expected);
    expect(moneyReservationSchema.parse(owned).coordinationOwner).toBe(ATOMIC_COORDINATION_OWNER);
    const stripped = { ...owned };
    // Reflect deletion keeps this test's static literal type out of the schema assertions.
    Reflect.deleteProperty(stripped, "coordinationOwner");
    expect(() => moneyReservationSchema.parse(stripped)).toThrow();
    expect(() => moneyReservationSchema.parse({ ...owned, coordinationOwner: "other" })).toThrow();
  });
  it("requires exact immutable ownership and leaves public/request identity unchanged", () => {
    const j = job(), owned = { ...j, coordinationOwner: ATOMIC_COORDINATION_OWNER };
    expect(storedExecutionJob(owned, j.ownerUid, j.requestId).coordinationOwner).toBe(ATOMIC_COORDINATION_OWNER);
    expect(() => storedExecutionJob({ ...owned, coordinationOwner: "other" }, j.ownerUid, j.requestId)).toThrow();
    expect(() => requireStandaloneOwnership(j)).not.toThrow();
    expect(() => requireStandaloneOwnership(owned)).toThrow("COORDINATOR_OWNED_OPERATION");
    expect(() => requireAtomicOwnership(owned, owned)).not.toThrow();
    expect(() => requireAtomicOwnership(j, owned)).toThrow("COORDINATOR_OWNERSHIP_MISMATCH");
    expect(() => coordinatorInput({ ...input, coordinationOwner: ATOMIC_COORDINATION_OWNER })).toThrow();
    expect(publicJob(owned)).toEqual(publicJob(j));
    expect(executionClientFingerprint(j.ownerUid, coordinatorInput(input))).toBe(executionClientFingerprint(j.ownerUid, input));
  });
});
