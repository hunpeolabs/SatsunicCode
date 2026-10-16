import { onCall, HttpsError } from "firebase-functions/https";
import { onSchedule } from "firebase-functions/scheduler";
import { onDocumentCreated } from "firebase-functions/firestore";
import { z } from "zod";
import {
  reportQuery,
  learnerQuery,
  growthScope,
  type GrowthSnapshot,
} from "../../../packages/contracts/src/growth";
import {
  emptyReport,
  addMember,
  finishReport,
  type ReportMember,
} from "../../../packages/domain/src/growth";
import { utcDay } from "../../../packages/domain/src/achievements";
import {
  db,
  options,
  actor,
  enabled,
  staff,
  parse,
  digest,
  expiry,
  DAY,
  rate,
  liveSubject,
  safeRef,
  encodeCursor,
  decodeCursor,
} from "./core";
/** Suppress the whole breakdown when subtraction could expose a small cohort. */
export function privateBreakdowns(
  value: GrowthSnapshot,
  identityAccess: boolean,
): GrowthSnapshot {
  if (identityAccess) return value;
  const countries = value.countries.some(
      (c) => c.count === null || c.count < 5,
    ),
    sources = value.sources.some((s) =>
      [s.visitors, s.registrations, s.active].some((n) => n > 0 && n < 5),
    );
  return {
    ...value,
    countries: countries ? [] : value.countries,
    sources: sources ? [] : value.sources,
    warnings: [
      ...value.warnings,
      ...(countries || sources ? ["SMALL_GROUPS_HIDDEN"] : []),
    ],
  };
}
const jobRefSchema = z
  .object({ reportJobRef: z.string().regex(/^[a-f0-9]{64}$/) })
  .strict();
export const getGrowthSnapshot = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(reportQuery, r.data),
    now = Date.now();
  if (
    q.untilDayInclusive > utcDay(now) ||
    Date.parse(q.fromDay) < now - 120 * DAY
  )
    throw new HttpsError("invalid-argument", "Choose a recent date range.");
  const key = digest(q),
    head = db().doc(`growthSnapshotHeads/${key}`);
  return db().runTransaction(async (tx) => {
    const config = await enabled(tx, "growth");
    const privacy =
      (await tx.get(db().doc("growthHealth/privacy"))).data()?.epoch ?? 0;
    const id = digest({
        query: key,
        bucket: Math.floor(now / 300000),
        privacy,
      }),
      job = db().doc(`growthJobs/${id}`);
    const grant = await staff(tx, u.uid, "growth-read", q.scope);
    const [j, h] = await Promise.all([tx.get(job), tx.get(head)]),
      snapshot = h.exists
        ? await tx.get(db().doc(`growthSnapshots/${h.data()!.snapshotId}`))
        : null;
    const baseline = (await tx.get(db().doc("growthConfig/current"))).data()
      ?.baselineState;
    const accumulator = emptyReport(
      q.fromDay,
      q.untilDayInclusive,
      q.scope,
      now,
      config.startedAt,
    );
    if (baseline !== "complete") accumulator.warnings.push("BASELINE_PENDING");
    accumulator.warnings.push("PROJECTION_EVENTUAL");
    accumulator.sourceWatermark =
      (await tx.get(db().doc("growthHealth/reconciliation"))).data()
        ?.throughReceivedAt ?? 0;
    let failureQuery: FirebaseFirestore.Query = db()
      .collection("growthProjectionFailures")
      .where("state", "==", "failed");
    if (q.feature || q.scope !== "global")
      failureQuery = failureQuery.where("feature", "==", q.feature ?? q.scope);
    const failedProjections = await tx.get(failureQuery.count());
    if (failedProjections.data().count)
      accumulator.warnings.push("PROJECTION_ERRORS");
    const tick = await rate(tx, "growth-read", u.uid, 60);
    if (!j.exists)
      tx.create(job, {
        privacyEpoch: privacy,
        type: "report",
        query: q,
        key,
        scopeKey: q.scope,
        state: "pending",
        phase: "members",
        cursor: null,
        asOf: now,
        startedAt: config.startedAt,
        attempts: 0,
        processed: 0,
        retryAt: now,
        accumulator,
        expireAt: expiry(now + DAY),
      });
    tick();
    const value = (
      snapshot?.data()?.privacyEpoch === privacy &&
      snapshot?.data()?.expireAt?.toMillis() > now
        ? snapshot?.data()?.value
        : undefined
    ) as GrowthSnapshot | undefined;
    return {
      schemaVersion: 1,
      state: value
        ? "ready"
        : j.data()?.state === "failed"
          ? "unavailable"
          : "pending",
      ...(value
        ? {
            snapshot: privateBreakdowns(
              value,
              grant.permissions.includes("learners-read"),
            ),
          }
        : {}),
      reportJobRef: id,
    };
  });
});
export const getGrowthReportStatus = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(jobRefSchema, r.data);
  return db().runTransaction(async (tx) => {
    await enabled(tx, "growth");
    const j = await tx.get(safeRef("growthJobs", q.reportJobRef)),
      v = j.data();
    if (!v || v.expireAt.toMillis() <= Date.now())
      throw new HttpsError("not-found", "Report unavailable.");
    const grant = await staff(tx, u.uid, "growth-read", v.scopeKey);
    const snapshot =
      v.state === "complete"
        ? await tx.get(db().doc(`growthSnapshots/${j.id}`))
        : null;
    const privacy =
      (await tx.get(db().doc("growthHealth/privacy"))).data()?.epoch ?? 0;
    return {
      schemaVersion: 1,
      state: v.privacyEpoch === privacy ? v.state : "failed",
      snapshot:
        v.privacyEpoch === privacy && snapshot?.data()?.value
          ? privateBreakdowns(
              snapshot.data()!.value,
              grant.permissions.includes("learners-read"),
            )
          : null,
      reason: v.state === "failed" ? "REPORT_BUDGET" : null,
    };
  });
});
/** Each invocation checkpoints one bounded page; publication only follows full reduction. */
export async function advanceReport(id: string) {
  const ref = safeRef("growthJobs", id);
  return db().runTransaction(async (tx) => {
    const config = await tx.get(db().doc("growthConfig/current"));
    if (config.data()?.growthEnabled !== true) return false;
    const s = await tx.get(ref),
      j = s.data();
    if (
      !j ||
      ["complete", "failed"].includes(j.state) ||
      j.expireAt.toMillis() <= Date.now() ||
      j.retryAt > Date.now()
    )
      return false;
    if (j.processed > 2000000) {
      tx.update(ref, { state: "failed", reason: "REPORT_BUDGET" });
      return false;
    }
    const privacy =
      (await tx.get(db().doc("growthHealth/privacy"))).data()?.epoch ?? 0;
    if (privacy !== j.privacyEpoch) {
      tx.update(ref, { state: "failed", reason: "PRIVACY_CHANGED" });
      return false;
    }
    const q = j.query,
      from = utcDay(Date.parse(q.fromDay) - 29 * DAY),
      to = q.untilDayInclusive,
      until = Date.parse(to) + DAY;
    let query: FirebaseFirestore.Query;
    if (j.phase === "members")
      query = db()
        .collection("growthMemberships")
        .where(
          "scopeKey",
          "in",
          q.feature
            ? [q.feature]
            : q.scope === "global"
              ? [
                  "global",
                  "dsa",
                  "ai-builder",
                  "roadmaps",
                  "projects",
                  "interviews",
                  "ask",
                ]
              : [q.scope],
        )
        .where("day", ">=", from)
        .where("day", "<=", to)
        .orderBy("day")
        .orderBy("__name__");
    else if (j.phase === "registrations")
      query = db()
        .collection("growthAccountRegistrations")
        .where("authCreatedAt", ">=", Date.parse(q.fromDay) - 30 * DAY)
        .where("authCreatedAt", "<", until)
        .orderBy("authCreatedAt")
        .orderBy("__name__");
    else if (j.phase === "reduce")
      query = db()
        .collection(`growthReportMembers/${id}/growthReportRows`)
        .orderBy("__name__");
    else if (j.phase === "countries") {
      query = db().collection("growthLearners").orderBy("__name__");
      if (q.scope !== "global")
        query = query.where("tracks", "array-contains", q.scope);
    } else {
      query = db()
        .collection("growthFacts")
        .where("occurredAt", ">=", Date.parse(q.fromDay))
        .where("occurredAt", "<=", Math.min(j.asOf, until - 1))
        .orderBy("occurredAt")
        .orderBy("__name__");
      if (q.feature || q.scope !== "global")
        query = query.where("feature", "==", q.feature ?? q.scope);
    }
    if (j.cursor) query = query.startAfter(...j.cursor);
    const page = await tx.get(query.limit(100));
    let acc = j.accumulator as GrowthSnapshot;
    if (j.phase === "members") {
      const updates = new Map<
        string,
        {
          ref: FirebaseFirestore.DocumentReference;
          data: FirebaseFirestore.DocumentData;
        }
      >();
      for (const d of page.docs) {
        const m = d.data();
        if (m.firstAt > j.asOf || m.expireAt.toMillis() <= Date.now()) continue;
        const key = m.subjectKey,
          entry = updates.get(key) ?? {
            ref: db().doc(`growthReportMembers/${id}/growthReportRows/${key}`),
            data: {
              kind: m.kind === "visitor" ? "browser" : "account",
              source: m.source ?? "unknown",
              expireAt: expiry(Date.now() + DAY),
            },
          };
        const flags = {
          visit: m.kind === "visitor",
          active: m.kind === "active",
          solve: m.solve === true && m.solveAt <= j.asOf,
        };
        if (m.scopeKey === (q.feature ?? q.scope))
          entry.data[`days.${m.day}`] = flags;
        if (m.scopeKey !== "global")
          entry.data[`features.${m.scopeKey}.${m.day}`] = flags;
        if (m.firstVisit) entry.data.firstVisit = m.firstVisit;
        updates.set(key, entry);
      }
      const refs = [...updates.values()];
      const olds = refs.length
        ? await tx.getAll(...refs.map((v) => v.ref))
        : [];
      refs.forEach((v, i) => {
        const data = {
          ...olds[i]!.data(),
          kind: v.data.kind,
          source: v.data.source,
          expireAt: v.data.expireAt,
          ...(v.data.firstVisit ? { firstVisit: v.data.firstVisit } : {}),
          days: { ...(olds[i]!.data()?.days ?? {}) },
          featureDays: { ...(olds[i]!.data()?.featureDays ?? {}) },
        };
        for (const [k, value] of Object.entries(v.data))
          if (k.startsWith("days.")) data.days[k.slice(5)] = value;
          else if (k.startsWith("features.")) {
            const [, f, day] = k.split(".");
            data.featureDays[f!] = {
              ...(data.featureDays[f!] ?? {}),
              [day!]: value,
            };
          }
        tx.set(v.ref, data);
      });
    } else if (j.phase === "registrations") {
      for (const d of page.docs) {
        const v = d.data();
        if (v.observedAt > j.asOf || v.excluded) continue;
        const data = {
          registeredAt: v.authCreatedAt,
          classification: v.classification,
          source: v.source ?? "unknown",
          ...(v.activationAt ? { activationAt: v.activationAt } : {}),
          ...(v.solveAt ? { solveAt: v.solveAt } : {}),
          expireAt: expiry(Date.now() + DAY),
        };
        // Global registration cohort only: scoped reports do not borrow unrelated account denominators.
        if (q.scope === "global" && !q.feature) {
          tx.set(
            db().doc(`growthReportMembers/${id}/growthReportRows/${d.id}`),
            { ...data, kind: "account" },
            { merge: true },
          );
          if (v.browserSubjectKey && v.browserCohortEligible)
            tx.set(
              db().doc(
                `growthReportMembers/${id}/growthReportRows/${v.browserSubjectKey}`,
              ),
              { ...data, kind: "browser", firstVisit: v.browserFirstAt },
              { merge: true },
            );
        }
      }
    } else if (j.phase === "reduce") {
      const subjects = page.docs.length
        ? await tx.getAll(
            ...page.docs.map((d) => db().doc(`growthSubjects/${d.id}`)),
          )
        : [];
      const primaryKeys = [
        ...new Set(
          subjects.flatMap((d) =>
            d.data()?.primaryAccount
              ? [d.data()!.primaryAccount as string]
              : [],
          ),
        ),
      ];
      const primaryDocs = primaryKeys.length
        ? await tx.getAll(
            ...primaryKeys.map((k) => db().doc(`growthSubjects/${k}`)),
          )
        : [];
      const excludedPrimary = new Set(
        primaryDocs
          .filter((d) => d.data()?.analyticsExcluded || d.data()?.deletionState)
          .map((d) => d.id),
      );
      for (let i = 0; i < page.docs.length; i++) {
        const subject = subjects[i]!.data();
        if (
          !subject ||
          subject.deletionState ||
          subject.analyticsExcluded ||
          excludedPrimary.has(subject.primaryAccount)
        )
          continue;
        const m = page.docs[i]!.data();
        if (subject.revokedAtMs && m.kind === "browser") continue;
        addMember(acc, {
          ...m,
          days: subject.revokedAtMs ? {} : (m.days ?? {}),
          featureDays: subject.revokedAtMs ? {} : m.featureDays,
        } as ReportMember);
      }
    } else if (j.phase === "countries") {
      const fences = page.size
        ? await tx.getAll(
            ...page.docs.map((d) => db().doc(`growthSubjects/${d.id}`)),
          )
        : [];
      page.docs.forEach((d, i) => {
        if (
          fences[i]?.data()?.deletionState ||
          fences[i]?.data()?.analyticsExcluded
        )
          return;
        const country = d.data().country ?? "unknown";
        let cell = acc.countries.find((c) => c.country === country);
        if (!cell) {
          cell = { country, count: 0 };
          acc.countries.push(cell);
        }
        cell.count = (cell.count ?? 0) + 1;
      });
    } else {
      const keys = [
        ...new Set(
          page.docs.flatMap(
            (d) =>
              [d.data().subjectKey, d.data().accountSubjectKey].filter(
                Boolean,
              ) as string[],
          ),
        ),
      ];
      const docs = keys.length
        ? await tx.getAll(...keys.map((k) => db().doc(`growthSubjects/${k}`)))
        : [];
      const fences = new Map(docs.map((d) => [d.id, d.data()]));
      const primaryKeys = [
        ...new Set(
          docs.flatMap((d) =>
            d.data()?.primaryAccount
              ? [d.data()!.primaryAccount as string]
              : [],
          ),
        ),
      ];
      const primaryDocs = primaryKeys.length
        ? await tx.getAll(
            ...primaryKeys.map((k) => db().doc(`growthSubjects/${k}`)),
          )
        : [];
      const excludedPrimary = new Set(
        primaryDocs
          .filter((d) => d.data()?.analyticsExcluded || d.data()?.deletionState)
          .map((d) => d.id),
      );
      for (const d of page.docs) {
        const v = d.data();
        if (
          [v.subjectKey, v.accountSubjectKey].filter(Boolean).some((k) => {
            const f = fences.get(k);
            return (
              !f ||
              f.deletionState ||
              f.revokedAtMs ||
              f.analyticsExcluded ||
              excludedPrimary.has(f.primaryAccount)
            );
          })
        )
          continue;
        let feature = acc.features.find((f) => f.feature === v.feature);
        if (!feature) {
          feature = {
            feature: v.feature,
            opens: 0,
            active: 0,
            runIntent: 0,
            submitIntent: 0,
          };
          acc.features.push(feature);
        }
        if (v.kind === "page" || v.kind === "open") feature.opens++;
        if (v.kind === "run_intent") feature.runIntent++;
        if (v.kind === "submit_intent") feature.submitIntent++;
        if (
          [
            "ACCEPTED",
            "WRONG_ANSWER",
            "TIME_LIMIT",
            "MEMORY_LIMIT",
            "COMPILE_ERROR",
            "RUNTIME_ERROR",
            "FAILED_INFRA",
          ].includes(v.kind)
        ) {
          let n = acc.verdicts.find((a) => a.verdict === v.kind);
          if (!n) {
            n = { verdict: v.kind, count: 0 };
            acc.verdicts.push(n);
          }
          n.count++;
        }
      }
    }
    const last = page.docs.at(-1),
      full = page.size === 100,
      phase = full
        ? j.phase
        : (
            {
              members: "registrations",
              registrations: "reduce",
              reduce: "counters",
              counters: "countries",
              countries: "done",
            } as Record<string, string>
          )[j.phase];
    const cursor = full
      ? [
          ...(["reduce", "countries"].includes(j.phase)
            ? []
            : [
                last!.data()[
                  j.phase === "registrations"
                    ? "authCreatedAt"
                    : j.phase === "counters"
                      ? "occurredAt"
                      : "day"
                ],
              ]),
          last!.id,
        ]
      : null;
    if (phase === "done") {
      const head = db().doc(`growthSnapshotHeads/${j.key}`),
        h = await tx.get(head);
      const before =
        q.scope === "global" && !q.feature
          ? await tx.get(
              db()
                .collection("growthAccountRegistrations")
                .where("excluded", "==", false)
                .where("authCreatedAt", "<", Date.parse(q.fromDay))
                .count(),
            )
          : null;
      acc = finishReport(acc, before?.data().count ?? 0);
      acc.countries = acc.countries.map((c) => ({
        ...c,
        count: (c.count ?? 0) < 5 ? null : c.count,
      }));
      if (q.scope !== "global" || q.feature)
        acc.warnings.push("REGISTRATION_COHORT_GLOBAL_ONLY");
      tx.set(db().doc(`growthSnapshots/${id}`), {
        value: acc,
        privacyEpoch: privacy,
        scopeKey: q.scope,
        expireAt: expiry(Date.now() + 395 * DAY),
      });
      if (!h.exists || h.data()!.completeAt < j.asOf)
        tx.set(head, { snapshotId: id, completeAt: j.asOf, scopeKey: q.scope });
      tx.update(ref, {
        state: "complete",
        phase,
        completedAt: Date.now(),
        accumulator: acc,
      });
      return false;
    }
    tx.update(ref, {
      state: "pending",
      phase,
      cursor,
      processed: j.processed + page.size,
      accumulator: acc,
      retryAt: Date.now(),
    });
    return true;
  });
}
/** Poison partitions become an explicit failed job; no partial snapshot is published. */
export async function advanceReportSafely(id: string, advance = advanceReport) {
  try {
    return await advance(id);
  } catch {
    await db().runTransaction(async (tx) => {
      const ref = safeRef("growthJobs", id),
        doc = await tx.get(ref),
        v = doc.data();
      if (!v || v.state !== "pending") return;
      const attempts = (v.attempts ?? 0) + 1;
      tx.update(ref, {
        attempts,
        state: attempts >= 5 ? "failed" : "pending",
        reason: "PROCESSING_ERROR",
        retryAt: Date.now() + Math.min(300000, 1000 * 2 ** attempts),
      });
    });
    return false;
  }
}
export const startGrowthReport = onDocumentCreated(
  { ...options, document: "growthJobs/{jobId}", retry: true },
  async (e) => {
    for (let i = 0; i < 20; i++)
      if (!(await advanceReportSafely(e.params.jobId))) break;
  },
);
export const continueGrowthReports = onSchedule(
  { ...options, schedule: "every 1 minutes" },
  async () => {
    const jobs = await db()
      .collection("growthJobs")
      .where("state", "==", "pending")
      .where("retryAt", "<=", Date.now())
      .orderBy("retryAt")
      .limit(10)
      .get();
    for (const j of jobs.docs)
      for (let i = 0; i < 5; i++) if (!(await advanceReportSafely(j.id))) break;
  },
);
export const listGrowthLearners = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(learnerQuery, r.data),
    filters = { ...q, cursor: undefined },
    sort = q.namePrefix ? "normalizedName" : "joinedAt",
    cursor = decodeCursor(
      q.cursor,
      filters,
      z.tuple([
        z.union([z.string(), z.number()]),
        z.string().regex(/^[a-f0-9]{64}$/),
      ]),
    );
  return db().runTransaction(async (tx) => {
    await enabled(tx, "growth");
    await staff(tx, u.uid, "learners-read", q.scope);
    let query: FirebaseFirestore.Query = db().collection("growthLearners");
    if (q.scope !== "global")
      query = query.where("tracks", "array-contains", q.scope);
    if (q.country) query = query.where("country", "==", q.country);
    if (q.activity) query = query.where("activityState", "==", q.activity);
    if (q.namePrefix) {
      const name = q.namePrefix.toLocaleLowerCase();
      query = query
        .where("normalizedName", ">=", name)
        .where("normalizedName", "<=", name + "\uf8ff");
    } else
      query = query
        .where("joinedAt", ">=", Date.parse(q.fromDay))
        .where("joinedAt", "<", Date.parse(q.untilDayInclusive) + DAY);
    query = query
      .orderBy(sort, q.namePrefix ? "asc" : "desc")
      .orderBy("__name__");
    if (cursor) query = query.startAfter(...cursor);
    const s = await tx.get(query.limit(21)),
      last = s.docs[19];
    const fences = s.size
      ? await tx.getAll(
          ...s.docs.map((d) => db().doc(`growthSubjects/${d.id}`)),
        )
      : [];
    return {
      schemaVersion: 1,
      items: s.docs
        .slice(0, 20)
        .flatMap((d, i) =>
          fences[i]?.data()?.deletionState ? [] : [learnerDTO(d.id, d.data())],
        ),
      nextCursor:
        s.size > 20
          ? encodeCursor(filters, [last!.data()[sort], last!.id])
          : null,
      asOf: Date.now(),
    };
  });
});
const learnerDTO = (id: string, v: FirebaseFirestore.DocumentData) => ({
  learnerRef: id,
  name: v.displayName ?? "",
  country: v.country ?? null,
  countrySource: v.countrySource ?? null,
  joinedAt: v.joinedAt,
  lastActiveAt: v.lastQualifyingAt ?? null,
  xp: v.derivedXP ?? 0,
  solves: v.verifiedSolves ?? 0,
  activityState: v.activityState ?? "inactive",
});
export const getGrowthLearner = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(
      z
        .object({
          learnerRef: z.string().regex(/^[a-f0-9]{64}$/),
          scope: growthScope,
        })
        .strict(),
      r.data,
    );
  return db().runTransaction(async (tx) => {
    await enabled(tx, "growth");
    await staff(tx, u.uid, "learners-read", q.scope);
    await liveSubject(tx, q.learnerRef);
    const s = await tx.get(safeRef("growthLearners", q.learnerRef)),
      v = s.data();
    if (!v || (q.scope !== "global" && !v.tracks?.includes(q.scope)))
      throw new HttpsError("not-found", "Learner unavailable.");
    let activity: FirebaseFirestore.Query = db()
      .collection("growthFacts")
      .where("accountSubjectKey", "==", s.id)
      .orderBy("occurredAt", "desc");
    if (q.scope !== "global")
      activity = activity.where("feature", "==", q.scope);
    const recent = await tx.get(activity.limit(20)),
      summary = v.privateUserRef
        ? await tx.get(
            db().doc(`users/${v.privateUserRef}/achievementSummary/current`),
          )
        : null;
    return {
      schemaVersion: 1,
      learner: learnerDTO(s.id, v),
      badges: summary?.data()?.badges ?? [],
      activity: recent.docs
        .filter((d) => d.data().expireAt.toMillis() > Date.now())
        .map((d) => ({
          feature: d.data().feature,
          kind: d.data().kind,
          at: d.data().occurredAt,
        })),
    };
  });
});
export const getGrowthHealth = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(z.object({ scope: growthScope }).strict(), r.data);
  return db().runTransaction(async (tx) => {
    const c = await enabled(tx, "growth");
    await staff(tx, u.uid, "growth-read", q.scope);
    const [projection, reconciliation, baseline] = await tx.getAll(
      db().doc("growthHealth/projection"),
      db().doc("growthHealth/reconciliation"),
      db().doc("growthConfig/current"),
    );
    let jobs: FirebaseFirestore.Query = db().collection("growthJobs");
    if (q.scope !== "global") jobs = jobs.where("scopeKey", "==", q.scope);
    let failures: FirebaseFirestore.Query = db()
      .collection("growthProjectionFailures")
      .where("state", "==", "failed");
    if (q.scope !== "global")
      failures = failures.where("feature", "==", q.scope);
    const failedProjection = await tx.get(failures.count());
    const [pending, failed] = await Promise.all([
      tx.get(jobs.where("state", "==", "pending").count()),
      tx.get(jobs.where("state", "==", "failed").count()),
    ]);
    return {
      schemaVersion: 1,
      projectionLagMs:
        q.scope === "global" ? (projection!.data()?.eventLagMs ?? null) : null,
      reconciledThrough:
        q.scope === "global"
          ? (reconciliation!.data()?.throughReceivedAt ?? null)
          : null,
      baselineState: baseline!.data()?.baselineState ?? "pending",
      failedProjections: failedProjection.data().count,
      pendingReports: pending.data().count,
      failedReports: failed.data().count,
      coverageStartedAt: c.startedAt,
      asOf: Date.now(),
      scope: q.scope,
      source: "first-party",
      visitorCountry: "not-collected",
      countrySource: "self-reported",
      maxDays: 90,
    };
  });
});
