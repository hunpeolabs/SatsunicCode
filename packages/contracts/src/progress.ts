import { z } from "zod/v3";
export const learningRequest = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("status"),
      topicId: z.string().min(1).max(80),
      status: z.enum(["NOT_STARTED", "LEARNING", "REVIEWED", "NEEDS_REVIEW"]),
      expectedRevision: z.number().int().min(0).optional(),
      requestId: z.string().uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal("activity"),
      path: z.string().min(1).max(180),
      requestId: z.string().uuid(),
    })
    .strict(),
  z
    .object({
      action: z.literal("practice"),
      catalogVersion: z.literal("dsa-v1"),
      slug: z.string().regex(/^[a-z0-9-]{1,100}$/),
      status: z.enum(["NOT_STARTED", "LEARNING", "PRACTICED", "NEEDS_REVIEW"]),
      expectedRevision: z.number().int().min(0),
      requestId: z.string().uuid(),
    })
    .strict(),
]);
export type LearningStatus =
  "NOT_STARTED" | "LEARNING" | "REVIEWED" | "NEEDS_REVIEW";
export type ProgressSummary = {
  activePlan: string | null;
  statuses: Record<string, LearningStatus>;
  resume: string | null;
  drafts: { id: string; language: string; challengeRevision: string }[];
  saved: { id: string }[];
  topicRevisions?: Record<string, number>;
};

export const timezoneInput = z
  .string()
  .max(80)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value }).format();
      return true;
    } catch {
      return false;
    }
  });
export const learnerProfileInput = z
  .object({
    displayName: z.string().trim().max(80),
    bio: z.string().trim().max(240),
    targetRole: z.string().trim().max(80),
    weeklyDayGoal: z.number().int().min(1).max(7).nullable(),
    timezone: timezoneInput,
  })
  .strict();
export const changeLearnerProfileRequest = z
  .object({
    input: learnerProfileInput,
    expectedRevision: z.number().int().min(0),
    requestId: z.string().uuid(),
  })
  .strict();
export const learnerDashboardRequest = z
  .object({
    eventCursor: z
      .string()
      .regex(/^\d{13}_[0-9a-f-]{36}$/)
      .optional(),
  })
  .strict();
export type LearnerProfileInput = z.infer<typeof learnerProfileInput>;
export type LearnerProfile = LearnerProfileInput & {
  revision: number;
  changedAtMs: number | null;
  timezoneSinceMs: number | null;
};
export type PracticeStatus =
  "NOT_STARTED" | "LEARNING" | "PRACTICED" | "NEEDS_REVIEW";
export type PracticeEntry = { status: PracticeStatus; revision: number };
export type LearningEvent = {
  id: string;
  resource: string;
  status: string;
  atMs: number;
  day: string;
  timezone: string;
};
export type LearnerDashboard = {
  profile: LearnerProfile;
  statuses: Record<string, PracticeEntry>;
  fetchedAtMs: number;
  historyStartMs: number | null;
  historyTimezone: string;
  days: { day: string; count: number }[];
  daysAvailable: boolean;
  calendarFrom: string;
  today: string;
  weekStart: string;
  activeDays: number;
  currentStreak: number;
  bestStreak: number;
  events: LearningEvent[];
  eventsAvailable: boolean;
  nextEventCursor: string | null;
};

export const learnerProfileSchema: z.ZodType<LearnerProfile> =
  learnerProfileInput.extend({
    revision: z.number().int().nonnegative(),
    changedAtMs: z.number().nullable(),
    timezoneSinceMs: z.number().nullable(),
  });
export const learnerDashboardSchema: z.ZodType<LearnerDashboard> = z.object({
  profile: learnerProfileSchema,
  statuses: z
    .record(
      z.object({
        status: z.enum([
          "NOT_STARTED",
          "LEARNING",
          "PRACTICED",
          "NEEDS_REVIEW",
        ]),
        revision: z.number().int().nonnegative(),
      }),
    )
    .refine((v) => Object.keys(v).length <= 451),
  fetchedAtMs: z.number(),
  historyStartMs: z.number().nullable(),
  historyTimezone: timezoneInput,
  days: z
    .array(
      z.object({
        day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        count: z.number().int().positive(),
      }),
    )
    .max(84),
  daysAvailable: z.boolean(),
  calendarFrom: z.string(),
  today: z.string(),
  weekStart: z.string(),
  activeDays: z.number().int().nonnegative(),
  currentStreak: z.number().int().nonnegative(),
  bestStreak: z.number().int().nonnegative(),
  events: z
    .array(
      z.object({
        id: z.string(),
        resource: z.string(),
        status: z.string(),
        atMs: z.number(),
        day: z.string(),
        timezone: timezoneInput,
      }),
    )
    .max(20),
  eventsAvailable: z.boolean(),
  nextEventCursor: z.string().nullable(),
});
