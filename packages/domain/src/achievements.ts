import { z } from "zod";
import { requestId, countryCode, pageCursor } from "../../contracts/src/growth";
export const XP = { easy: 10, medium: 25, hard: 50 } as const;
export const BADGES = [
  {
    id: "first-solve",
    target: 1,
    kind: "solves",
    vi: "Bài đúng đầu tiên",
    en: "First solve",
  },
  {
    id: "problem-solver",
    target: 10,
    kind: "solves",
    vi: "Bền bỉ giải bài",
    en: "Problem solver",
  },
  {
    id: "dsa-explorer",
    target: 3,
    kind: "topics",
    vi: "Khám phá DSA",
    en: "DSA explorer",
  },
  {
    id: "consistent-learner",
    target: 3,
    kind: "days",
    vi: "Giữ nhịp học",
    en: "Consistent learner",
  },
  {
    id: "weekly-goal",
    target: 5,
    kind: "days",
    vi: "Một tuần trọn vẹn",
    en: "Weekly goal",
  },
] as const;
export const preferenceInput = z
  .object({
    requestId,
    expectedRevision: z.number().int().nonnegative(),
    input: z
      .object({
        publicParticipation: z.boolean(),
        publicName: z
          .string()
          .trim()
          .min(1)
          .max(40)
          .refine((v) => !/[\u0000-\u001f\u007f]/.test(v))
          .nullable(),
        country: countryCode.nullable(),
        displayCountry: z.boolean(),
      })
      .strict()
      .refine((v) => !v.publicParticipation || !!v.publicName),
  })
  .strict();
export const leaderboardQuery = z
  .object({
    track: z.literal("dsa"),
    period: z.enum(["week", "month", "all"]),
    country: countryCode.optional(),
    cursor: pageCursor,
  })
  .strict();
export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10);
export function weekStart(ms: number) {
  const d = new Date(utcDay(ms));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return utcDay(+d);
}
export interface AchievementSummary {
  xp: number;
  solves: number;
  topics: string[];
  weeks: Record<string, string[]>;
  revision: number;
  asOf: number;
  badges: string[];
  pending: boolean;
}
export function nextAward(
  s: AchievementSummary,
  difficulty: keyof typeof XP,
  topics: string[],
  at: number,
): AchievementSummary {
  const week = weekStart(at),
    days = [...new Set([...(s.weeks[week] ?? []), utcDay(at)])].sort(),
    allTopics = [...new Set([...s.topics, ...topics])].sort();
  const solves = s.solves + 1,
    earned = BADGES.filter(
      (b) =>
        (b.kind === "solves"
          ? solves
          : b.kind === "topics"
            ? allTopics.length
            : days.length) >= b.target,
    ).map((b) => b.id);
  return {
    ...s,
    xp: s.xp + XP[difficulty],
    solves,
    topics: allTopics,
    weeks: {
      ...Object.fromEntries(
        Object.entries(s.weeks).filter(
          ([key]) => Date.parse(key) >= Math.max(s.asOf, at) - 120 * 86400000,
        ),
      ),
      [week]: days,
    },
    badges: [...new Set([...s.badges, ...earned])],
    revision: s.revision + 1,
    asOf: Math.max(s.asOf, at),
    pending: false,
  };
}
export const emptySummary = (): AchievementSummary => ({
  xp: 0,
  solves: 0,
  topics: [],
  weeks: {},
  revision: 0,
  asOf: 0,
  badges: [],
  pending: false,
});
export function rankScores<T extends { score: number; key: string }>(
  rows: T[],
) {
  let rank = 0,
    last = -1;
  return [...rows]
    .sort((a, b) => b.score - a.score || a.key.localeCompare(b.key))
    .map((r, i) => {
      if (r.score !== last) rank = i + 1;
      last = r.score;
      return { ...r, rank };
    });
}
