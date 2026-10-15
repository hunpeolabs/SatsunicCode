import { describe, expect, it } from "vitest";
import {
  admitBudget,
  budgetDispatchId,
  currentBudgetAuthority,
  settleBudget,
  type BudgetAuthority,
  type BudgetMonth,
} from "../../functions/src/execution/budget";

const now = Date.UTC(2026, 9, 12, 12);
const authority: BudgetAuthority = {
  workspace: "hunpeo97",
  environment: "main",
  enabled: true,
  revision: "a".repeat(64),
  billingMonth: "2026-10",
  verifiedAtMs: now - 1_000,
  expiresAtMs: now + 1_000,
  totalUsageLimitMicroUsd: 42_000_000,
  netSpendLimitMicroUsd: 12_000_000,
  ledgerLimitMicroUsd: 42_000_000,
  untrackedUsageMicroUsd: 1,
};
const month: BudgetMonth = {
  month: "2026-10",
  heldMicroUsd: 10,
  spentMicroUsd: 20,
  revision: 0,
  initializationEvidenceHash: "b".repeat(64),
};
describe("DSA money admission; no credits, provider or candidate execution", () => {
  it("uses integer gross money, tracks held and spent separately, and includes shared usage", () => {
    expect(admitBudget(month, authority, 12_000_000 - 31, now)).toMatchObject({
      heldMicroUsd: 12_000_000 - 21,
      spentMicroUsd: 20,
      revision: 1,
    });
    expect(() => admitBudget(month, authority, 12_000_000 - 30, now)).toThrow(
      "MONTHLY_BUDGET_EXCEEDED",
    );
    expect(month.heldMicroUsd).toBe(10);
    expect(() =>
      admitBudget(
        month,
        { ...authority, totalUsageLimitMicroUsd: 35, ledgerLimitMicroUsd: 35 },
        5,
        now,
      ),
    ).toThrow("MONTHLY_BUDGET_EXCEEDED");
  });
  it("refuses disabled, stale/future, zero, higher-than-approved and wrong-workspace authority", () => {
    for (const patch of [
      { enabled: false },
      { expiresAtMs: now },
      { verifiedAtMs: now + 1 },
      { expiresAtMs: now + 7_200_001 },
      { totalUsageLimitMicroUsd: 0 },
      { netSpendLimitMicroUsd: 0 },
      { ledgerLimitMicroUsd: 42_000_001 },
      { totalUsageLimitMicroUsd: 80_000_001 },
      { netSpendLimitMicroUsd: 80_000_001 },
      { workspace: "other" },
      { environment: "other" },
    ])
      expect(() =>
        currentBudgetAuthority({ ...authority, ...patch }, now),
      ).toThrow();
  });
  it("does not carry a prior billing-month readback or job into a new month", () => {
    expect(() =>
      currentBudgetAuthority({ ...authority, billingMonth: "2026-09" }, now),
    ).toThrow("BUDGET_AUTHORITY_UNAVAILABLE");
    expect(() =>
      admitBudget({ ...month, month: "2026-09" }, authority, 1, now),
    ).toThrow("WRONG_BUDGET_MONTH");
  });
  it("rejects corrupt, fractional, unsafe or unexpected ledger/authority fields", () => {
    for (const patch of [
      { heldMicroUsd: -1 },
      { heldMicroUsd: 0.5 },
      { spentMicroUsd: Number.MAX_VALUE },
      { revision: 1_000_000_000 },
      { initializationEvidenceHash: "unverified" },
      { extra: true },
    ])
      expect(() =>
        admitBudget({ ...month, ...patch }, authority, 1, now),
      ).toThrow();
    expect(() =>
      currentBudgetAuthority({ ...authority, credits: 30_000_000 }, now),
    ).toThrow();
    for (const amount of [0, -1, 0.2, NaN, Infinity, 80_000_001])
      expect(() => admitBudget(month, authority, amount, now)).toThrow();
  });
  it("releases only the exact hold and records actual overruns without hiding them", () => {
    expect(settleBudget(month, 10, 5)).toMatchObject({
      heldMicroUsd: 0,
      spentMicroUsd: 25,
      revision: 1,
    });
    const overrun = settleBudget(month, 10, 50_000_000);
    expect(overrun.spentMicroUsd).toBe(50_000_020);
    expect(() => admitBudget(overrun, authority, 1, now)).toThrow(
      "MONTHLY_BUDGET_EXCEEDED",
    );
    expect(() => settleBudget(month, 11, 0)).toThrow("INVALID_BUDGET_HOLD");
    expect(() => settleBudget(month, 10, -1)).toThrow();
  });
  it("dispatch identity is stable across retries, owner-separated and rejects path injection", () => {
    const requestId = "123e4567-e89b-42d3-a456-426614174000";
    const a = budgetDispatchId({ ownerUid: "a", requestId });
    expect(a).toMatch(/^[a-f0-9]{64}$/);
    expect(budgetDispatchId({ ownerUid: "a", requestId })).toBe(a);
    expect(budgetDispatchId({ ownerUid: "b", requestId })).not.toBe(a);
    expect(() => budgetDispatchId({ ownerUid: "../a", requestId })).toThrow();
  });
});
