import { describe, it, expect } from "vitest";
import {
  emptySummary,
  nextAward,
  weekStart,
  rankScores,
  preferenceInput,
} from "../../packages/domain/src/achievements";
describe("achievement rules v1", () => {
  it("awards 10/25/50 for canonical difficulty", () => {
    let s = emptySummary();
    for (const d of ["easy", "medium", "hard"] as const)
      s = nextAward(s, d, [d], Date.parse("2026-10-05"));
    expect(s.xp).toBe(85);
    expect(s.solves).toBe(3);
    expect(s.badges).toContain("first-solve");
    expect(s.badges).toContain("dsa-explorer");
  });
  it("counts distinct UTC days and does not move asOf backwards", () => {
    let s = emptySummary();
    for (const d of [7, 5, 5, 6])
      s = nextAward(s, "easy", ["arrays"], Date.parse(`2026-10-0${d}`));
    expect(s.weeks["2026-10-05"]).toHaveLength(3);
    expect(s.badges).toContain("consistent-learner");
    expect(s.asOf).toBe(Date.parse("2026-10-07"));
  });
  it("uses Monday UTC across a year boundary", () => {
    expect(weekStart(Date.parse("2027-01-01"))).toBe("2026-12-28");
  });
  it("uses competition ranks and stable ties", () => {
    expect(
      rankScores([
        { key: "b", score: 10 },
        { key: "a", score: 10 },
        { key: "c", score: 5 },
      ]).map((x) => [x.key, x.rank]),
    ).toEqual([
      ["a", 1],
      ["b", 1],
      ["c", 3],
    ]);
  });
  it("requires explicit named public participation and ISO country", () => {
    const base = {
      requestId: crypto.randomUUID(),
      expectedRevision: 0,
      input: {
        publicParticipation: true,
        publicName: null,
        country: "VN",
        displayCountry: false,
      },
    };
    expect(preferenceInput.safeParse(base).success).toBe(false);
    expect(
      preferenceInput.safeParse({
        ...base,
        input: { ...base.input, publicName: "An", country: "ZZ" },
      }).success,
    ).toBe(false);
    expect(
      preferenceInput.safeParse({
        ...base,
        input: { ...base.input, publicParticipation: false },
      }).success,
    ).toBe(true);
  });
});
