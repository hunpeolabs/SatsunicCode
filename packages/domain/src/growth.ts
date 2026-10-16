import type { GrowthSnapshot } from "../../contracts/src/growth";
import { utcDay } from "./achievements";
const DAY = 86400000;
// Firebase Admin creationTime is an RFC 1123 date with second precision.
export const authTimeAtOrAfter = (created: number, boundary: number) =>
  Math.floor(created / 1000) >= Math.floor(boundary / 1000);
export interface ReportMember {
  kind: "browser" | "account";
  source?: string;
  firstVisit?: number;
  registeredAt?: number;
  activationAt?: number;
  solveAt?: number;
  classification?: string;
  featureDays?: Record<string, Record<string, { active?: boolean }>>;
  days: Record<string, { visit?: boolean; active?: boolean; solve?: boolean }>;
}
export function emptyReport(
  fromDay: string,
  untilDayInclusive: string,
  scope: string,
  asOf: number,
  started: number,
): GrowthSnapshot {
  const from = Date.parse(fromDay),
    to = Date.parse(untilDayInclusive);
  return {
    schemaVersion: 1,
    fromDay,
    untilDayInclusive,
    scope,
    asOf,
    sourceWatermark: asOf,
    coverageStartedAt: started,
    warnings: [],
    metrics: {
      visitors: 0,
      registrations: 0,
      active: 0,
      solvers: 0,
      dau: 0,
      wau: 0,
      mau: 0,
      totalAccounts: 0,
    },
    days: Array.from({ length: Math.round((to - from) / DAY) + 1 }, (_, i) => ({
      day: utcDay(from + i * DAY),
      visitors: 0,
      registrations: 0,
      active: 0,
      solves: 0,
      accounts: 0,
    })),
    sources: [],
    features: [],
    funnel: {
      visitors: 0,
      registered: 0,
      activated: 0,
      solved: 0,
      provisional: false,
    },
    retention: [],
    verdicts: [],
    countries: [],
  };
}
export function addMember(snapshot: GrowthSnapshot, m: ReportMember) {
  const from = Date.parse(snapshot.fromDay),
    end = Date.parse(snapshot.untilDayInclusive) + DAY,
    toDay = utcDay(end - DAY),
    days = Object.entries(m.days),
    period = days.filter(
      ([d]) => d >= snapshot.fromDay && d <= snapshot.untilDayInclusive,
    ),
    active = period.some(([, v]) => v.active),
    visitor = period.some(([, v]) => v.visit);
  const source = m.source ?? "unknown";
  let src = snapshot.sources.find((s) => s.source === source);
  if (!src) {
    src = { source, visitors: 0, registrations: 0, active: 0 };
    snapshot.sources.push(src);
  }
  if (m.kind === "browser" && visitor) {
    snapshot.metrics.visitors++;
    src.visitors++;
  }
  if (m.kind === "account") {
    if (
      m.registeredAt !== undefined &&
      m.registeredAt >= from &&
      m.registeredAt < end
    ) {
      const row = snapshot.days.find((d) => d.day === utcDay(m.registeredAt!));
      if (row) row.accounts++;
    }
    for (const [feature, fd] of Object.entries(m.featureDays ?? {})) {
      if (
        Object.entries(fd).some(
          ([day, v]) =>
            day >= snapshot.fromDay &&
            day <= snapshot.untilDayInclusive &&
            v.active,
        )
      ) {
        let f = snapshot.features.find((f) => f.feature === feature);
        if (!f) {
          f = { feature, opens: 0, active: 0, runIntent: 0, submitIntent: 0 };
          snapshot.features.push(f);
        }
        f.active++;
      }
    }
    if (active) {
      snapshot.metrics.active++;
      src.active++;
    }
    if (period.some(([, v]) => v.solve)) snapshot.metrics.solvers++;
    for (const [n, key] of [
      [1, "dau"],
      [7, "wau"],
      [30, "mau"],
    ] as const)
      if (
        days.some(
          ([d, v]) => v.active && Date.parse(d) >= end - n * DAY && d <= toDay,
        )
      )
        snapshot.metrics[key]++;
    if (
      m.classification === "new" &&
      m.registeredAt !== undefined &&
      m.registeredAt >= from &&
      m.registeredAt < end
    ) {
      snapshot.metrics.registrations++;
      src.registrations++;
      const day = utcDay(m.registeredAt),
        row = snapshot.days.find((d) => d.day === day);
      if (row) row.registrations++;
      let cohort = snapshot.retention.find((c) => c.day === day);
      if (!cohort) {
        cohort = {
          day,
          registered: 0,
          d1: { eligible: 0, returned: 0 },
          d7: { eligible: 0, returned: 0 },
          d30: { eligible: 0, returned: 0 },
        };
        snapshot.retention.push(cohort);
      }
      cohort.registered++;
      for (const n of [1, 7, 30] as const) {
        const target = utcDay(Date.parse(day) + n * DAY),
          cell = cohort[`d${n}`];
        if (Date.parse(target) + DAY <= Math.min(end, snapshot.asOf)) {
          cell.eligible++;
          if (m.days[target]?.active) cell.returned++;
        }
      }
    }
  }
  for (const [day, v] of period) {
    const row = snapshot.days.find((d) => d.day === day);
    if (!row) continue;
    if (m.kind === "browser" && v.visit) row.visitors++;
    if (m.kind === "account" && v.active) row.active++;
    if (m.kind === "account" && v.solve) row.solves++;
  }
  if (
    m.kind === "browser" &&
    visitor &&
    m.firstVisit !== undefined &&
    m.firstVisit >= from &&
    m.firstVisit < end
  ) {
    const f = snapshot.funnel;
    f.visitors++;
    if (m.firstVisit + 21 * DAY > end) f.provisional = true;
    const reg = m.registeredAt;
    if (
      m.classification === "new" &&
      reg !== undefined &&
      authTimeAtOrAfter(reg, m.firstVisit) &&
      reg <= m.firstVisit + 7 * DAY &&
      reg < end
    ) {
      f.registered++;
      if (
        m.activationAt !== undefined &&
        m.activationAt >= reg &&
        m.activationAt <= reg + 7 * DAY &&
        m.activationAt < end
      ) {
        f.activated++;
        if (
          m.solveAt !== undefined &&
          m.solveAt >= m.activationAt &&
          m.solveAt <= reg + 14 * DAY &&
          m.solveAt < end
        )
          f.solved++;
      }
    }
  }
  return snapshot;
}
export function finishReport(s: GrowthSnapshot, accountsBefore: number) {
  let cumulative = accountsBefore;
  for (const d of s.days) {
    cumulative += d.accounts;
    d.accounts = cumulative;
  }
  s.metrics.totalAccounts = cumulative;
  s.sources.sort((a, b) => b.visitors - a.visitors);
  s.retention.sort((a, b) => a.day.localeCompare(b.day));
  if (Date.parse(s.fromDay) < s.coverageStartedAt)
    s.warnings.push("PARTIAL_COVERAGE");
  if (s.funnel.provisional) s.warnings.push("PROVISIONAL_COHORT");
  return s;
}
