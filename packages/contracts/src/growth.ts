import { z } from "zod";
export const growthFeature = z.enum([
  "dsa",
  "ai-builder",
  "roadmaps",
  "projects",
  "interviews",
  "ask",
]);
export type GrowthFeature = z.infer<typeof growthFeature>;
export const growthSource = z.enum([
  "direct",
  "google",
  "facebook",
  "linkedin",
  "youtube",
  "reddit",
  "bing",
  "duckduckgo",
  "newsletter",
  "referral",
  "unknown",
]);
export const growthKind = z.enum([
  "page",
  "open",
  "run_intent",
  "submit_intent",
  "bookmark_saved",
  "progress_saved",
]);
export const requestId = z.string().uuid();
export const capability = z.string().regex(/^[a-f0-9]{64}\.[a-f0-9]{64}$/);
export const dayKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine(
    (v) =>
      Number.isFinite(Date.parse(v)) &&
      new Date(v).toISOString().slice(0, 10) === v,
  );
export const growthScope = z.enum([
  "global",
  "dsa",
  "ai-builder",
  "roadmaps",
  "projects",
  "interviews",
  "ask",
]);
export const growthRange = z
  .object({
    fromDay: dayKey,
    untilDayInclusive: dayKey,
    timezone: z.literal("UTC"),
    scope: growthScope.default("global"),
  })
  .strict()
  .refine((v) => {
    const d =
      (Date.parse(v.untilDayInclusive) - Date.parse(v.fromDay)) / 86400000;
    return d >= 0 && d < 90;
  }, "Choose at most 90 days.");
export const growthSessionInput = z
  .object({
    requestId,
    consentVersion: z.literal("v1"),
    browserNonce: z.string().uuid(),
    source: growthSource,
    medium: z
      .enum([
        "organic",
        "social",
        "email",
        "referral",
        "cpc",
        "direct",
        "unknown",
      ])
      .default("unknown"),
  })
  .strict();
export const growthEvent = z
  .object({
    eventId: requestId,
    kind: growthKind,
    feature: growthFeature,
    clientAtMs: z.number().int().nonnegative().optional(),
  })
  .strict();
export const growthIngest = z
  .object({
    requestId,
    sessionCapability: capability,
    events: z.array(growthEvent).min(1).max(20),
  })
  .strict()
  .refine(
    (v) => new Set(v.events.map((e) => e.eventId)).size === v.events.length,
  );
export const sessionCommand = z
  .object({ requestId, sessionCapability: capability })
  .strict();
export const reportQuery = z
  .object({
    ...growthRange.shape,
    section: z
      .enum(["overview", "acquisition", "dsa", "features", "retention"])
      .default("overview"),
    feature: growthFeature.optional(),
  })
  .strict()
  .refine((v) => {
    const d =
      (Date.parse(v.untilDayInclusive) - Date.parse(v.fromDay)) / 86400000;
    return d >= 0 && d < 90;
  })
  .refine(
    (v) => v.scope === "global" || !v.feature || v.feature === v.scope,
    "Feature must match scope.",
  );
export const countryCode = z
  .string()
  .length(2)
  .regex(/^[A-Z]{2}$/)
  .refine((v) => ISO_COUNTRIES.has(v));
const ISO_COUNTRIES = new Set(
  "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW".split(
    " ",
  ),
);
export const countryCodes = [...ISO_COUNTRIES].sort();
export const pageCursor = z.string().max(1500).optional();
export const learnerQuery = z
  .object({
    ...growthRange.shape,
    country: countryCode.optional(),
    activity: z.enum(["active", "inactive"]).optional(),
    namePrefix: z.string().trim().max(40).optional(),
    cursor: pageCursor,
  })
  .strict()
  .refine(
    (v) =>
      (Date.parse(v.untilDayInclusive) - Date.parse(v.fromDay)) / 86400000 <
        90 && v.fromDay <= v.untilDayInclusive,
  )
  .refine(
    (v) => !v.namePrefix || (!v.country && !v.activity),
    "Search or filters, not both.",
  );
export interface GrowthSnapshot {
  schemaVersion: 1;
  fromDay: string;
  untilDayInclusive: string;
  scope: string;
  asOf: number;
  sourceWatermark: number;
  coverageStartedAt: number;
  warnings: string[];
  metrics: {
    visitors: number;
    registrations: number;
    active: number;
    solvers: number;
    dau: number;
    wau: number;
    mau: number;
    totalAccounts: number;
  };
  days: {
    day: string;
    visitors: number;
    registrations: number;
    active: number;
    solves: number;
    accounts: number;
  }[];
  sources: {
    source: string;
    visitors: number;
    registrations: number;
    active: number;
  }[];
  features: {
    feature: string;
    opens: number;
    active: number;
    runIntent: number;
    submitIntent: number;
  }[];
  funnel: {
    visitors: number;
    registered: number;
    activated: number;
    solved: number;
    provisional: boolean;
  };
  retention: {
    day: string;
    registered: number;
    d1: { eligible: number; returned: number };
    d7: { eligible: number; returned: number };
    d30: { eligible: number; returned: number };
  }[];
  verdicts: { verdict: string; count: number }[];
  countries: { country: string; count: number | null }[];
}
