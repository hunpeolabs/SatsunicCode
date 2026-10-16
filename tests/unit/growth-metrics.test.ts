import { describe, it, expect } from "vitest";
import {
  emptyReport,
  addMember,
  finishReport,
  authTimeAtOrAfter,
} from "../../packages/domain/src/growth";
import {
  growthIngest,
  reportQuery,
  growthSessionInput,
  learnerQuery,
} from "../../packages/contracts/src/growth";
const time = (day: string) => Date.parse(day + "T12:00:00Z");
const snapshot = () =>
  emptyReport(
    "2026-10-01",
    "2026-10-10",
    "global",
    time("2026-10-10"),
    time("2026-09-01"),
  );
describe("growth metric meaning", () => {
  it("compares Auth creation at source precision without losing same-second signup", () => {
    expect(authTimeAtOrAfter(10000, 10999)).toBe(true);
    expect(authTimeAtOrAfter(9999, 10000)).toBe(false);
    const s = snapshot(),
      first = time("2026-10-01") + 750;
    addMember(s, {
      kind: "browser",
      classification: "new",
      firstVisit: first,
      registeredAt: Math.floor(first / 1000) * 1000,
      days: { "2026-10-01": { visit: true } },
    });
    expect(s.funnel.registered).toBe(1);
  });
  it("deduplicates one learner across days and counts rolling windows", () => {
    const s = snapshot();
    addMember(s, {
      kind: "account",
      days: {
        "2026-10-01": { active: true },
        "2026-10-10": { active: true, solve: true },
      },
    });
    expect(s.metrics).toMatchObject({
      active: 1,
      solvers: 1,
      dau: 1,
      wau: 1,
      mau: 1,
      visitors: 0,
    });
    expect(s.days[0]!.active).toBe(1);
  });
  it("does not turn visits or reported progress into a solve", () => {
    const s = snapshot();
    addMember(s, { kind: "browser", days: { "2026-10-10": { visit: true } } });
    addMember(s, { kind: "account", days: { "2026-10-10": { active: true } } });
    expect(s.metrics.solvers).toBe(0);
    expect(s.metrics.visitors).toBe(1);
  });
  it("keeps same-cohort funnel and excludes existing accounts", () => {
    const s = snapshot();
    const m = {
      kind: "browser" as const,
      firstVisit: time("2026-10-01"),
      registeredAt: time("2026-10-02"),
      activationAt: time("2026-10-03"),
      solveAt: time("2026-10-04"),
      days: { "2026-10-01": { visit: true } },
    };
    addMember(s, { ...m, classification: "new" });
    addMember(s, { ...m, classification: "existing" });
    expect(s.funnel).toMatchObject({
      visitors: 2,
      registered: 1,
      activated: 1,
      solved: 1,
      provisional: true,
    });
  });
  it("excludes a first-session record without a visit in the requested scope", () => {
    const s = snapshot();
    addMember(s, { kind: "browser", firstVisit: time("2026-10-01"), days: {} });
    expect(s.funnel.visitors).toBe(0);
  });
  it("cannot exceed nested conversion counts or attribute late signup", () => {
    const s = snapshot();
    addMember(s, {
      kind: "browser",
      classification: "new",
      firstVisit: time("2026-10-01"),
      registeredAt: time("2026-10-09"),
      activationAt: time("2026-10-09"),
      solveAt: time("2026-10-09"),
      days: {},
    });
    expect(s.funnel.registered).toBe(0);
    expect(s.funnel.solved).toBe(0);
  });
  it("censors incomplete UTC retention days", () => {
    const s = snapshot();
    addMember(s, {
      kind: "account",
      classification: "new",
      registeredAt: time("2026-10-09"),
      days: { "2026-10-10": { active: true } },
    });
    expect(s.retention[0]!.d1).toEqual({ eligible: 0, returned: 0 });
    expect(s.retention[0]!.d30.eligible).toBe(0);
  });
  it("counts exact-day retention with eligible denominators", () => {
    const s = snapshot();
    addMember(s, {
      kind: "account",
      classification: "new",
      registeredAt: time("2026-10-01"),
      days: { "2026-10-02": { active: true }, "2026-10-08": { active: true } },
    });
    expect(s.retention[0]!.d1).toEqual({ eligible: 1, returned: 1 });
    expect(s.retention[0]!.d7.returned).toBe(1);
  });
  it("includes the pre-range account baseline", () => {
    const s = snapshot();
    addMember(s, {
      kind: "account",
      classification: "new",
      registeredAt: time("2026-10-03"),
      days: {},
    });
    finishReport(s, 12);
    expect(s.days[0]!.accounts).toBe(12);
    expect(s.metrics.totalAccounts).toBe(13);
  });
  it("counts per-feature people, not activity volume", () => {
    const s = snapshot();
    addMember(s, {
      kind: "account",
      days: {},
      featureDays: {
        dsa: { "2026-10-01": { active: true }, "2026-10-02": { active: true } },
      },
    });
    expect(s.features[0]!.active).toBe(1);
  });
});
describe("growth boundary", () => {
  const q = {
    fromDay: "2026-10-01",
    untilDayInclusive: "2026-10-10",
    timezone: "UTC",
    scope: "dsa",
  };
  it("rejects arbitrary URLs, fields, and forged trusted outcomes", () => {
    expect(
      growthSessionInput.safeParse({
        requestId: crypto.randomUUID(),
        browserNonce: crypto.randomUUID(),
        consentVersion: "v1",
        source: "https://example.com/private",
      }).success,
    ).toBe(false);
    expect(
      growthIngest.safeParse({
        requestId: crypto.randomUUID(),
        sessionCapability: "a".repeat(64) + "." + "b".repeat(64),
        events: [
          { eventId: crypto.randomUUID(), kind: "ACCEPTED", feature: "dsa" },
        ],
      }).success,
    ).toBe(false);
  });
  it("bounds queries and prevents scope escape", () => {
    expect(reportQuery.safeParse({ ...q, feature: "ask" }).success).toBe(false);
    expect(
      reportQuery.safeParse({ ...q, untilDayInclusive: "2027-01-01" }).success,
    ).toBe(false);
    expect(reportQuery.safeParse({ ...q, fromDay: "2026-02-30" }).success).toBe(
      false,
    );
    expect(reportQuery.safeParse(q).success).toBe(true);
  });
  it("keeps directory search and filter indexes bounded", () => {
    expect(
      learnerQuery.safeParse({ ...q, namePrefix: "An", country: "VN" }).success,
    ).toBe(false);
  });
});
