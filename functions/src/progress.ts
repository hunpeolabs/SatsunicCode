import { createHash } from "node:crypto";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { logger } from "firebase-functions";
import {
  learnerActor,
  learnerOptions,
  admitLearnerRead,
} from "./learner-access";
import {
  learningRequest,
  learnerDashboardRequest,
  type LearningStatus,
  type ProgressSummary,
  type LearnerDashboard,
  type LearningEvent,
  type PracticeEntry,
} from "../../packages/contracts/src/progress";
import { dsaProblems } from "../../packages/domain/src/dsa-catalog";
import {
  validLearningPath,
  learningTopics,
  localDay,
  shiftDay,
  mondayOf,
  currentStreak,
} from "../../packages/domain/src/progress";
import { learnerQuota, profileValue } from "./learner-profile";

const known = new Set(dsaProblems.map((p) => p.slug));
const periodKey = (zone: string, since: number | null) =>
  createHash("sha256").update(`${zone}:${since}`).digest("hex").slice(0, 16);

export const changeLearningProgress = onCall(
  learnerOptions,
  async (request) => {
    const uid = learnerActor(request, "profile-progress"),
      parsed = learningRequest.safeParse(request.data);
    if (!parsed.success)
      throw new HttpsError("invalid-argument", "Invalid learning update.");
    const data = parsed.data;
    if (
      data.action === "status" &&
      !learningTopics.some((t) => t.id === data.topicId)
    )
      throw new HttpsError("invalid-argument", "Unknown topic.");
    if (data.action === "activity" && !validLearningPath(data.path, known))
      throw new HttpsError("invalid-argument", "Unknown learning destination.");
    if (
      data.action === "practice" &&
      !(known.has(data.slug) || data.slug === "peak-requests")
    )
      throw new HttpsError("invalid-argument", "Unknown practice item.");
    const db = getFirestore(),
      started = Date.now();
    const result = await db.runTransaction(async (tx) => {
      const receipt = db.doc(`users/${uid}/learningRequests/${data.requestId}`),
        seen = await tx.get(receipt),
        payload = JSON.stringify(data);
      if (seen.exists) {
        if (seen.data()!.payload !== payload)
          throw new HttpsError("already-exists", "Request ID already used.");
        return seen.data()!.result ?? { saved: true };
      }
      // Shared order: receipt → profile → item → quota → aggregates.
      // Read the profile before the serializing quota, as profile saves do.
      const profile =
        data.action !== "activity"
          ? profileValue(
              (
                await tx.get(db.doc(`users/${uid}/learnerProfile/current`))
              ).data(),
            )
          : null;
      const slug = data.action === "practice" ? data.slug : "";
      const ref = db.doc(
        data.action === "status"
          ? `users/${uid}/topicStatuses/${data.topicId}`
          : data.action === "practice"
            ? `users/${uid}/practiceStatuses/dsa-v1--${slug}`
            : `users/${uid}/learningActivity/resume`,
      );
      const old = (await tx.get(ref)).data(),
        revision = old?.revision ?? 0;
      if (
        data.action !== "activity" &&
        data.expectedRevision !== undefined &&
        data.expectedRevision !== revision
      )
        throw new HttpsError(
          "aborted",
          "Progress changed in another session. Reload before saving.",
        );
      const quota = await learnerQuota(tx, uid),
        now = quota.now;
      const changed =
        data.action === "activity"
          ? old?.path !== data.path
          : (old?.status ?? "NOT_STARTED") !== data.status;
      const meaningful =
        data.action !== "activity" &&
        changed &&
        data.status !== "NOT_STARTED" &&
        !(old?.reachedStates ?? []).includes(data.status);
      const summaryRef = db.doc(`users/${uid}/learningSummary/current`);
      // A materialized map has at most 451 known entries. Never scan an unbounded collection.
      const summary =
        data.action !== "activity"
          ? ((await tx.get(summaryRef)).data() ?? {})
          : {};
      const day = meaningful && profile ? localDay(now, profile.timezone) : "";
      const period =
        meaningful && profile
          ? periodKey(profile.timezone, profile.timezoneSinceMs)
          : "";
      const dayRef =
        meaningful && profile
          ? db.doc(`users/${uid}/learningDays/${day}--${period}`)
          : null;
      const daily = dayRef ? (await tx.get(dayRef)).data() : undefined;
      const resource =
        data.action === "status" ? `topic:${data.topicId}` : `practice:${slug}`;
      const dayResources: string[] = daily?.resources ?? [];
      const newResourceDay = meaningful && !dayResources.includes(resource);
      const newDay = meaningful && !daily;
      const nextRevision = revision + (changed ? 1 : 0);
      if (changed)
        tx.set(ref, {
          ...(data.action === "activity"
            ? { path: data.path }
            : {
                status: data.status,
                source: "SELF_REPORTED",
                revision: nextRevision,
                reachedStates: meaningful
                  ? [...(old?.reachedStates ?? []), data.status]
                  : (old?.reachedStates ?? []),
                ...(data.action === "practice"
                  ? { slug, catalogVersion: data.catalogVersion }
                  : { topicId: data.topicId }),
              }),
          changedDate: FieldValue.serverTimestamp(),
          changedAtMs: now,
          schemaVersion: 1,
        });
      if (data.action !== "activity" && changed) {
        const next = { ...summary };
        if (data.action === "practice")
          next.statuses = {
            ...(summary.statuses ?? {}),
            [slug]: { status: data.status, revision: nextRevision },
          };
        if (meaningful && profile && dayRef) {
          const samePeriod = summary.period === period,
            last = samePeriod ? summary.lastActiveDay : null;
          const length =
            last === day
              ? summary.streak
              : last === shiftDay(day, -1)
                ? (summary.streak ?? 0) + 1
                : 1;
          Object.assign(next, {
            historyStartMs: summary.historyStartMs ?? now,
            activeDays: (summary.activeDays ?? 0) + (newDay ? 1 : 0),
            period,
            lastActiveDay: day,
            streak: length,
            bestStreak: Math.max(
              samePeriod ? (summary.bestStreak ?? 0) : 0,
              length,
            ),
          });
          if (newResourceDay)
            tx.set(dayRef, {
              day,
              period,
              timezone: profile.timezone,
              resources: [...dayResources, resource],
              count: dayResources.length + 1,
              changedAtMs: now,
            });
          tx.create(
            db.doc(`users/${uid}/learningEvents/${now}_${data.requestId}`),
            {
              resource,
              status: data.status,
              atMs: now,
              day,
              timezone: profile.timezone,
            },
          );
        }
        tx.set(summaryRef, next);
      }
      tx.set(quota.ref, quota.value);
      const ack = { saved: true, revision: nextRevision, changed };
      tx.create(receipt, {
        payload,
        result: ack,
        createdDate: FieldValue.serverTimestamp(),
      });
      return ack;
    });
    logger.info("learner.command", {
      action: data.action,
      outcome: "acknowledged",
      durationMs: Date.now() - started,
    });
    return result;
  },
);

export const getLearningProgress = onCall(learnerOptions, async (request) => {
  const uid = learnerActor(request, "profile-progress"),
    root = getFirestore().doc(`users/${uid}`);
  if (request.data && Object.keys(request.data).length)
    throw new HttpsError(
      "invalid-argument",
      "No progress selector is accepted.",
    );
  await admitLearnerRead(uid);
  const [user, statuses, resume, drafts, saved] = await Promise.all([
    root.get(),
    root.collection("topicStatuses").limit(30).get(),
    root.collection("learningActivity").doc("resume").get(),
    root.collection("drafts").orderBy("changedDate", "desc").limit(10).get(),
    root.collection("bookmarks").where("starred", "==", true).limit(10).get(),
  ]);
  const result: ProgressSummary = {
    activePlan: user.data()?.activePlan ?? null,
    statuses: Object.fromEntries(
      statuses.docs.map((d) => [d.id, d.data().status as LearningStatus]),
    ),
    topicRevisions: Object.fromEntries(
      statuses.docs.map((d) => [d.id, d.data().revision ?? 0]),
    ),
    resume: resume.data()?.path ?? null,
    drafts: drafts.docs.map((d) => ({
      id: d.id,
      language: d.data().language,
      challengeRevision: d.data().challengeRevision,
    })),
    saved: saved.docs.map((d) => ({ id: d.id })),
  };
  return result;
});

export const getLearnerDashboard = onCall(learnerOptions, async (request) => {
  const uid = learnerActor(request, "profile-progress"),
    parsed = learnerDashboardRequest.safeParse(request.data ?? {});
  if (!parsed.success)
    throw new HttpsError("invalid-argument", "Invalid dashboard request.");
  await admitLearnerRead(uid);
  const root = getFirestore().doc(`users/${uid}`),
    now = Date.now();
  const [profileDoc, summaryDoc] = await Promise.all([
    root.collection("learnerProfile").doc("current").get(),
    root.collection("learningSummary").doc("current").get(),
  ]);
  const profile = profileValue(profileDoc.data()),
    summary = summaryDoc.data() ?? {},
    today = localDay(now, profile.timezone),
    from = shiftDay(today, -83),
    period = periodKey(profile.timezone, profile.timezoneSinceMs);
  let eventsQuery = root
    .collection("learningEvents")
    .orderBy("atMs", "desc")
    .orderBy("__name__", "desc")
    .limit(21);
  if (parsed.data.eventCursor)
    eventsQuery = eventsQuery.startAfter(
      Number(parsed.data.eventCursor.slice(0, 13)),
      parsed.data.eventCursor,
    );
  const [days, events] = await Promise.allSettled([
    root
      .collection("learningDays")
      .where("period", "==", period)
      .where("day", ">=", from)
      .where("day", "<=", today)
      .orderBy("day")
      .limit(84)
      .get(),
    eventsQuery.get(),
  ]);
  const docs = events.status === "fulfilled" ? events.value.docs : [];
  const statuses = Object.fromEntries(
    Object.entries(summary.statuses ?? {}).filter(
      ([slug]) => known.has(slug) || slug === "peak-requests",
    ),
  ) as Record<string, PracticeEntry>;
  const result: LearnerDashboard = {
    profile,
    statuses,
    fetchedAtMs: now,
    historyStartMs: summary.historyStartMs ?? null,
    historyTimezone: profile.timezone,
    days:
      days.status === "fulfilled"
        ? days.value.docs.map((d) => ({
            day: d.data().day,
            count: d.data().count,
          }))
        : [],
    daysAvailable: days.status === "fulfilled",
    calendarFrom: from,
    today,
    weekStart: mondayOf(today),
    activeDays: summary.activeDays ?? 0,
    currentStreak:
      summary.period === period
        ? currentStreak(summary.lastActiveDay, summary.streak ?? 0, today)
        : 0,
    bestStreak: summary.period === period ? (summary.bestStreak ?? 0) : 0,
    events: docs
      .slice(0, 20)
      .map((d) => ({ id: d.id, ...d.data() }) as LearningEvent),
    eventsAvailable: events.status === "fulfilled",
    nextEventCursor: docs.length > 20 ? docs[19]!.id : null,
  };
  if (!result.daysAvailable || !result.eventsAvailable)
    logger.warn("learner.dashboard.partial", {
      daysAvailable: result.daysAvailable,
      eventsAvailable: result.eventsAvailable,
    });
  return result;
});
