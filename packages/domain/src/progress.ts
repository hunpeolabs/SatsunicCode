import { dsaGraph, dsaProblems, problemsFor, type DsaSet } from "./dsa-catalog";
import type { PracticeEntry } from "../../contracts/src/progress";
export const learningTopics = dsaGraph.map((t) => ({
  ...t,
  id: t.topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, ""),
}));
export function validLearningPath(
  path: string,
  referenceSlugs: ReadonlySet<string>,
) {
  if (
    path === "/learn/request-window" ||
    path === "/practice/peak-requests" ||
    path === "/practice/duplicate-check"
  )
    return true;
  const match = /^\/practice\/([a-z0-9-]+)$/.exec(path);
  return !!match && referenceSlugs.has(match[1]!);
}

/** Calendar arithmetic uses calendar dates, never 24 hours in a DST timezone. */
export function localDay(atMs: number, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(atMs);
  const part = (name: string) => parts.find((p) => p.type === name)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}
export function shiftDay(day: string, amount: number) {
  const date = new Date(`${day}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + amount);
  return date.toISOString().slice(0, 10);
}
export function mondayOf(day: string) {
  const dow = new Date(`${day}T12:00:00Z`).getUTCDay();
  return shiftDay(day, -((dow + 6) % 7));
}
export function currentStreak(
  lastDay: string | null,
  length: number,
  today: string,
) {
  return lastDay === today || lastDay === shiftDay(today, -1) ? length : 0;
}
export function canonicalPracticeSlug(slug: string) {
  return slug === "duplicate-check" ? "contains-duplicate" : slug;
}
export function practiceCounts(
  statuses: Record<string, PracticeEntry>,
  set: DsaSet,
) {
  const rows = problemsFor(set);
  return {
    total: rows.length,
    practiced: rows.filter((p) => statuses[p.slug]?.status === "PRACTICED")
      .length,
    review: rows.filter((p) => statuses[p.slug]?.status === "NEEDS_REVIEW")
      .length,
    learning: rows.filter((p) => statuses[p.slug]?.status === "LEARNING")
      .length,
  };
}
export function learningDestination(path: string | null) {
  if (path === "/learn/request-window")
    return { path, title: { vi: "Cửa sổ yêu cầu", en: "Request window" } };
  if (path === "/practice/peak-requests")
    return { path, title: { vi: "Lưu lượng cao điểm", en: "Peak requests" } };
  if (path === "/practice/duplicate-check")
    return { path, title: { vi: "Kiểm tra trùng lặp", en: "Duplicate check" } };
  const p = dsaProblems.find((p) => path === `/practice/${p.slug}`);
  return p
    ? { path: `/practice/${p.slug}`, title: { vi: p.title, en: p.title } }
    : null;
}
export function suggestedPractice(
  statuses: Record<string, PracticeEntry>,
  set: DsaSet,
  resume: string | null,
) {
  const recent = learningDestination(resume);
  if (recent) return { ...recent, reason: "RESUME" as const };
  const rows = problemsFor(set);
  const review = rows.find((p) => statuses[p.slug]?.status === "NEEDS_REVIEW");
  const next =
    review ?? rows.find((p) => statuses[p.slug]?.status !== "PRACTICED");
  return next
    ? {
        ...learningDestination(`/practice/${next.slug}`)!,
        reason: review ? ("REVIEW" as const) : ("NEXT" as const),
      }
    : null;
}
