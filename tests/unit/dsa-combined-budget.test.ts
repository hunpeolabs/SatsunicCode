import { describe, expect, it } from "vitest";
import { admitBudget, currentBudgetAuthority, requireBudgetProviderScope } from "../../functions/src/execution/budget";
import { vercelProviderScopeHash } from "../../functions/src/execution/vercel-identity";
import { metadataHash, requirePaidAdmission } from "../../functions/src/execution/proofs";
const now = Date.UTC(2026, 9, 14), sha = "a".repeat(64);
const target = { provider: "vercel-sandbox" as const, firebaseProject: "satsuniccode" as const,
  teamId: "team_dtLGNjdUdVHnPLE22vOJlugW", projectId: "prj_4AsB83CJcDdimYUe6aqieEoOWoIt" };
// Synthetic amounts prove rules only; none are a live financial authority.
const combined = { format: "combined-runner-budget-v1" as const, limitMicroUsd: 100_000_000 as const,
  target, providerScopeHash: vercelProviderScopeHash(target),
  qualificationLimitMicroUsd: 10_000_000, planExpenseMicroUsd: 21_320_000, planExpenseEvidenceHash: sha,
  legacyCarryMicroUsd: 5_000_000, legacyCarryEvidenceHash: sha, legacyCarryState: "RESERVED_UNRECONCILED" as const,
  legacyCoverage: "BOUNDED_COMPLETE" as const, otherExternalExposureMicroUsd: 1_000_000, externalExposureEvidenceHash: sha };
const authority = { workspace: "hunpeo97" as const, environment: "main" as const, enabled: true, revision: sha,
  billingMonth: "2026-10", verifiedAtMs: now - 1, expiresAtMs: now + 1000,
  totalUsageLimitMicroUsd: 100_000_000, netSpendLimitMicroUsd: 100_000_000, ledgerLimitMicroUsd: 100_000_000,
  untrackedUsageMicroUsd: 27_320_000, combined };
const month = { month: "2026-10", heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: sha };
const raw = { authority, month, admission: { format: "v1", revision: 0, enabled: true, overrunLatched: false },
  liabilities: { format: "v1", generationHash: sha, revision: 0, openByOriginMonth: {}, allocationReviewRevision: 0 },
  liabilityAuthority: { format: "v1", generationHash: sha, coveredBillingMonth: "2026-10", coverage: "COMPLETE",
    externalUnknownResolved: false, externalReservationEvidenceHash: metadataHash(combined), externalEvidenceHash: sha,
    clearedAllocationReviewRevision: 0, budgetAuthorityRevision: sha, periodExpenseEvidenceHash: sha,
    verifiedAtMs: now - 1, expiresAtMs: now + 1000 } };
describe("combined runner obligations remain reserved without false settlement", () => {
  it("admits within remaining headroom with unresolved but completely bounded exposure", () => {
    expect(requirePaidAdmission(raw, now).authority.combined?.legacyCarryState).toBe("RESERVED_UNRECONCILED");
    expect(admitBudget(month, authority, 72_680_000, now).heldMicroUsd).toBe(72_680_000);
    expect(() => admitBudget(month, authority, 72_680_001, now)).toThrow("MONTHLY_BUDGET_EXCEEDED");
  });
  it("requires the exact reviewed reservation packet", () => {
    expect(() => requirePaidAdmission({ ...raw, liabilityAuthority: { ...raw.liabilityAuthority,
      externalReservationEvidenceHash: "b".repeat(64) } }, now)).toThrow("GLOBAL_LIABILITY_AUTHORITY_UNAVAILABLE");
  });
  it("does not reuse budget authority across providers or projects", () => {
    expect(() => requireBudgetProviderScope(authority, combined.providerScopeHash)).not.toThrow();
    expect(() => requireBudgetProviderScope(authority, undefined)).toThrow("BUDGET_PROVIDER_SCOPE_MISMATCH");
    expect(() => requireBudgetProviderScope(authority, vercelProviderScopeHash({ ...target, projectId: "prj_other" }))).toThrow();
    expect(() => currentBudgetAuthority({ ...authority, combined: { ...combined, target: { ...target, projectId: "prj_other" } } }, now)).toThrow();
  });
  it("rejects omitted external reserves and an increased combined cap", () => {
    expect(() => currentBudgetAuthority({ ...authority, untrackedUsageMicroUsd: 0 }, now)).toThrow();
    expect(() => currentBudgetAuthority({ ...authority, combined: { ...combined, limitMicroUsd: 100_000_001 } }, now)).toThrow();
    expect(() => currentBudgetAuthority({ ...authority, combined: undefined }, now)).toThrow();
  });
});
