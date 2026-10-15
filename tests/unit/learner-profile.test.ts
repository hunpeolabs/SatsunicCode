import { describe, expect, it } from "vitest";
import {
  changeLearnerProfileRequest,
  learningRequest,
  learnerDashboardRequest,
} from "../../packages/contracts/src/progress";
import {
  canonicalPracticeSlug,
  localDay,
  shiftDay,
  mondayOf,
  currentStreak,
  practiceCounts,
  suggestedPractice,
} from "../../packages/domain/src/progress";
const profile = {
  displayName: "Learner",
  bio: "",
  targetRole: "",
  weeklyDayGoal: 3,
  timezone: "America/Chicago",
};
describe("private learner contract", () => {
  it("rejects ownership, provider, role, untrusted totals, verified statuses and invalid versions", () => {
    const request = {
      input: profile,
      expectedRevision: 0,
      requestId: crypto.randomUUID(),
    };
    expect(changeLearnerProfileRequest.safeParse(request).success).toBe(true);
    for (const extra of [
      { uid: "other" },
      { role: "admin" },
      { provider: "Google" },
    ])
      expect(
        changeLearnerProfileRequest.safeParse({ ...request, ...extra }).success,
      ).toBe(false);
    for (const input of [
      { ...profile, displayName: "a".repeat(81) },
      { ...profile, bio: "a".repeat(241) },
      { ...profile, weeklyDayGoal: 8 },
      { ...profile, timezone: "not/a-zone" },
      { ...profile, solved: 100 },
    ])
      expect(
        changeLearnerProfileRequest.safeParse({ ...request, input }).success,
      ).toBe(false);
    const command = {
      action: "practice",
      catalogVersion: "dsa-v1",
      slug: "contains-duplicate",
      status: "PRACTICED",
      expectedRevision: 0,
      requestId: crypto.randomUUID(),
    };
    expect(learningRequest.safeParse(command).success).toBe(true);
    for (const extra of [
      { status: "VERIFIED" },
      { status: "ACCEPTED" },
      { catalogVersion: "other" },
      { slug: "../other" },
      { ownerUid: "other" },
      { expectedRevision: -1 },
    ])
      expect(learningRequest.safeParse({ ...command, ...extra }).success).toBe(
        false,
      );
    expect(
      learnerDashboardRequest.safeParse({ eventCursor: "../../other" }).success,
    ).toBe(false);
  });
});
describe("calendar and distinct catalog semantics", () => {
  it("uses timezone midnight and calendar arithmetic across DST, leap and year boundaries", () => {
    expect(
      localDay(Date.parse("2026-03-08T05:59:59Z"), "America/Chicago"),
    ).toBe("2026-03-07");
    expect(
      localDay(Date.parse("2026-03-08T06:00:00Z"), "America/Chicago"),
    ).toBe("2026-03-08");
    expect(
      localDay(Date.parse("2026-11-01T06:30:00Z"), "America/Chicago"),
    ).toBe("2026-11-01");
    expect(
      localDay(Date.parse("2026-11-01T07:30:00Z"), "America/Chicago"),
    ).toBe("2026-11-01");
    expect(
      localDay(Date.parse("2026-10-11T17:00:00Z"), "Asia/Ho_Chi_Minh"),
    ).toBe("2026-10-12");
    expect(shiftDay("2024-02-28", 1)).toBe("2024-02-29");
    expect(shiftDay("2026-03-08", 1)).toBe("2026-03-09");
    expect(mondayOf("2027-01-01")).toBe("2026-12-28");
    expect(mondayOf("2026-10-12")).toBe("2026-10-12");
  });
  it("streak can end today or yesterday, never the day before", () => {
    expect(currentStreak("2026-10-12", 3, "2026-10-12")).toBe(3);
    expect(currentStreak("2026-10-11", 3, "2026-10-12")).toBe(3);
    expect(currentStreak("2026-10-10", 3, "2026-10-12")).toBe(0);
    expect(currentStreak(null, 0, "2026-10-12")).toBe(0);
  });
  it("canonical identity and real membership prevent duplicate and unrelated counts", () => {
    expect(canonicalPracticeSlug("duplicate-check")).toBe("contains-duplicate");
    const statuses = {
      "contains-duplicate": { status: "PRACTICED" as const, revision: 2 },
      "duplicate-check": { status: "PRACTICED" as const, revision: 2 },
      "peak-requests": { status: "PRACTICED" as const, revision: 2 },
      unknown: { status: "PRACTICED" as const, revision: 2 },
    };
    expect(practiceCounts(statuses, "neetcode150")).toMatchObject({
      practiced: 1,
      total: 150,
    });
    expect(practiceCounts(statuses, "blind75")).toMatchObject({
      practiced: 1,
      total: 75,
    });
    expect(practiceCounts(statuses, "all")).toMatchObject({
      practiced: 1,
      total: 450,
    });
    expect(suggestedPractice({}, "neetcode150", "//external.test")?.path).toBe(
      "/practice/contains-duplicate",
    );
    expect(
      suggestedPractice({}, "neetcode150", "/learn/request-window")?.reason,
    ).toBe("RESUME");
    expect(
      suggestedPractice(
        { "two-sum": { status: "NEEDS_REVIEW", revision: 1 } },
        "neetcode150",
        null,
      )?.path,
    ).toBe("/practice/two-sum");
  });
});
