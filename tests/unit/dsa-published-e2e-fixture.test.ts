import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import { createPublishedDsaE2eFixture } from "../integration/dsa-published-e2e-fixture";
import { admitBudget, currentBudgetAuthority } from "../../functions/src/execution/budget";

// Capture only the fixture's seeded records; no network, emulator or provider.
function database() {
  const values = new Map<string, unknown>();
  const batch = { set(path: string, value: unknown) { values.set(path, value); }, async commit() {} };
  const db = { settings() {}, doc(path: string) { return path; }, batch() { return batch; } };
  return { db: db as unknown as Firestore, values };
}
describe("published SDK fixture calendar; no production authority", () => {
  beforeEach(() => {
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:28613");
    vi.stubEnv("FUNCTIONS_EMULATOR", "true");
  });
  afterEach(() => vi.unstubAllEnvs());
  it.each(["2026-12-07T00:00:00Z", "2027-01-01T00:00:00Z", "2028-02-29T23:59:00Z"])(
    "seeds matching admissible budget and liability records at %s", async date => {
      const now = Date.parse(date), f = database();
      const fixture = await createPublishedDsaE2eFixture(f.db, "demo-dsa-ui-sdk", () => now);
      const month = date.slice(0, 7), authority = currentBudgetAuthority(f.values.get("executionBudgetAuthority/runner-main"), now);
      expect(authority.billingMonth).toBe(month);
      expect([...f.values.keys()].filter(key => key.startsWith("executionBudgetMonths/"))).toEqual([`executionBudgetMonths/${month}`]);
      expect(admitBudget(f.values.get(`executionBudgetMonths/${month}`), authority, 1000, now).heldMicroUsd).toBe(1000);
      expect(f.values.get("executionLiabilityAuthority/runner-main")).toMatchObject({ coveredBillingMonth: month });
      expect(fixture.counters()).toEqual({ syntheticCreates: 0, syntheticInputDeliveries: 0, realPaidCalls: 0 });
    });
  it("keeps production rollover and expiry rejection for old synthetic authority", async () => {
    const at = Date.parse("2026-12-31T23:59:00Z"), f = database();
    await createPublishedDsaE2eFixture(f.db, "demo-dsa-ui-sdk", () => at);
    const authority = f.values.get("executionBudgetAuthority/runner-main");
    expect(() => currentBudgetAuthority(authority, at + 60_000)).toThrow("BUDGET_AUTHORITY_UNAVAILABLE");
    expect(() => currentBudgetAuthority(authority, at + 3_600_000)).toThrow("BUDGET_AUTHORITY_UNAVAILABLE");
  });
  it("rejects invalid baselines before seeding", async () => {
    const now = Date.parse("2026-12-07T00:00:00Z");
    for (const baselineAtMs of [NaN, -1, now + 1, now - 3_600_000]) {
      const f = database();
      await expect(createPublishedDsaE2eFixture(f.db, "demo-dsa-ui-sdk", () => now, { baselineAtMs })).rejects.toThrow("INVALID_FIXTURE_BASELINE");
      expect(f.values.size).toBe(0);
    }
  });
  it("still refuses shared emulator and non-demo projects", async () => {
    const now = Date.parse("2026-12-07T00:00:00Z");
    await expect(createPublishedDsaE2eFixture(database().db, "satsuniccode", () => now)).rejects.toThrow("DEDICATED_DEMO_EMULATOR_REQUIRED");
    vi.stubEnv("FIRESTORE_EMULATOR_HOST", "127.0.0.1:8080");
    await expect(createPublishedDsaE2eFixture(database().db, "demo-dsa-ui-sdk", () => now)).rejects.toThrow("DEDICATED_DEMO_EMULATOR_REQUIRED");
  });
});
