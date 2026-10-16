import { storedExecutionJob } from "../execution/ledger";
import { ATOMIC_COORDINATION_OWNER } from "../execution/ownership";
import * as v1 from "firebase-functions/v1";
import {
  onDocumentCreated,
  onDocumentWritten,
} from "firebase-functions/firestore";
import { onSchedule } from "firebase-functions/scheduler";
import { getAuth } from "firebase-admin/auth";
import { FieldValue } from "firebase-admin/firestore";
import {
  growthFeature,
  type GrowthFeature,
} from "../../../packages/contracts/src/growth";
import {
  db,
  options,
  authOptions,
  digest,
  expiry,
  DAY,
  eventSession,
} from "./core";
import { authTimeAtOrAfter } from "../../../packages/domain/src/growth";

/** Auth facts are independent of optional browser attribution. Never backdate collection. */
export async function registerGrowthAccount(uid: string) {
  const user = await getAuth()
    .getUser(uid)
    .catch((error: unknown) => {
      if ((error as { code?: string })?.code === "auth/user-not-found")
        return null;
      // Let the Auth trigger retry transient failures instead of losing a registration.
      throw error;
    });
  if (!user || user.disabled || !user.providerData.length) return;
  return db().runTransaction(async (tx) => {
    const [config, subject, registration, grant] = await tx.getAll(
      db().doc("growthConfig/current"),
      db().doc(`growthSubjects/${digest({ uid })}`),
      db().doc(`growthAccountRegistrations/${digest({ uid })}`),
      db().doc(`studioManagementAccess/${uid}`),
    );
    const c = config!.data(),
      s = subject!.data(),
      created = Date.parse(user.metadata.creationTime);
    if (c?.growthEnabled !== true || s?.deletionState || registration!.exists)
      return;
    const now = Date.now(),
      excluded = grant!.data()?.active === true;
    if (!subject!.exists)
      tx.create(subject!.ref, {
        kind: "account",
        analyticsExcluded: excluded,
        generation: 1,
        createdAt: now,
      });
    tx.create(registration!.ref, {
      authCreatedAt: created,
      observedAt: now,
      classification: authTimeAtOrAfter(created, c.collectionStartedAtMs)
        ? "new"
        : "existing",
      excluded,
      source: "unknown",
      generation: s?.generation ?? 1,
    });
    tx.set(
      db().doc(`growthLearners/${digest({ uid })}`),
      {
        privateUserRef: uid,
        normalizedName: (user.displayName ?? "")
          .toLocaleLowerCase()
          .slice(0, 80),
        displayName: (user.displayName ?? "").slice(0, 80),
        joinedAt: created,
        firstObservedAt: now,
        scopeKey: "global",
        activityState: "inactive",
        country: null,
        countrySource: null,
        tracks: [],
      },
      { merge: true },
    );
  });
}
export const observeGrowthRegistration = v1
  .region("us-central1")
  .runWith(authOptions)
  .auth.user()
  .onCreate((u) => registerGrowthAccount(u.uid));

/** Persisted meaningful progress is an activation, never a trusted solve or XP. */
export async function recordGrowthActivity(
  uid: string,
  key: string,
  feature: GrowthFeature,
  at: number,
  kind: "activation" | "FAILED_INFRA" = "activation",
) {
  const account = digest({ uid });
  return db().runTransaction(async (tx) => {
    const [config, subject, registration] = await tx.getAll(
      db().doc("growthConfig/current"),
      db().doc(`growthSubjects/${account}`),
      db().doc(`growthAccountRegistrations/${account}`),
    );
    const c = config!.data(),
      s = subject!.data(),
      reg = registration!.data();
    if (
      c?.growthEnabled !== true ||
      !s ||
      s.deletionState ||
      s.revokedAtMs ||
      !reg ||
      !s.activeSessionId ||
      !Number.isSafeInteger(at) ||
      at < c.collectionStartedAtMs ||
      at > Date.now()
    )
      return;
    const link = await eventSession(tx, account, s.activeSessionId, at),
      l = link.data();
    if (
      !l ||
      l.revoked ||
      l.accountSubjectKey !== account ||
      at < l.startedAt ||
      at > l.expiresAtMs
    )
      return;
    const [browser, prior] = await tx.getAll(
      db().doc(`growthSubjects/${l.subjectKey}`),
      db().doc(`growthEvents/${digest({ activity: account, key, feature })}`),
    );
    if (
      !browser!.exists ||
      browser!.data()!.deletionState ||
      browser!.data()!.revokedAtMs ||
      prior!.exists
    )
      return;
    const now = Date.now();
    tx.create(prior!.ref, {
      eventId: prior!.id,
      feature,
      kind,
      sourceKind: "server",
      sourceKey: digest(key),
      sessionId: link.id,
      subjectKey: l.subjectKey,
      subjectGeneration: l.generation,
      accountSubjectKey: account,
      source: reg.source,
      occurredAt: at,
      receivedAt: now,
      expireAt: expiry(now + 45 * DAY),
    });
    if (kind === "FAILED_INFRA") return;
    tx.update(registration!.ref, {
      activationAt: Math.min(reg.activationAt ?? at, at),
    });
    tx.set(
      db().doc(`growthLearners/${account}`),
      {
        lastQualifyingAt: Math.max(s.lastQualifyingAt ?? 0, at),
        activityState: "active",
        tracks: FieldValue.arrayUnion(feature),
      },
      { merge: true },
    );
    tx.update(subject!.ref, {
      lastQualifyingAt: Math.max(s.lastQualifyingAt ?? 0, at),
    });
  });
}
export const observeGrowthLearning = onDocumentCreated(
  { ...options, document: "users/{uid}/learningEvents/{eventId}", retry: true },
  async (e) => {
    const value = e.data?.data();
    if (
      !value ||
      !["LEARNING", "PRACTICED", "NEEDS_REVIEW", "REVIEWED"].includes(
        value.status,
      )
    )
      return;
    const feature = value.resource?.startsWith("practice:")
      ? "dsa"
      : "roadmaps";
    await recordGrowthActivity(
      e.params.uid,
      e.params.eventId,
      feature,
      value.atMs,
    );
  },
);

/** Fence first. All APIs recheck fences; cached aggregate snapshots use a privacy epoch. */
export async function fenceGrowthDeletion(uid: string) {
  const account = digest({ uid });
  await db().runTransaction(async (tx) => {
    const ref = db().doc(`growthSubjects/${account}`),
      s = await tx.get(ref),
      job = db().doc(`growthDeletionJobs/${account}`),
      prior = await tx.get(job),
      registration = await tx.get(
        db().doc(`growthAccountRegistrations/${account}`),
      );
    if (prior.exists) return;
    tx.set(ref, {
      kind: "account",
      generation: (s.data()?.generation ?? 0) + 1,
      deletionState: "deleting",
      deletedAt: Date.now(),
    });
    tx.set(
      db().doc("growthHealth/privacy"),
      { epoch: FieldValue.increment(1), changedAt: Date.now() },
      { merge: true },
    );
    if (registration.exists) tx.update(registration.ref, { excluded: true });
    tx.create(job, {
      uid,
      account,
      phase: 0,
      state: "pending",
      createdAt: Date.now(),
    });
  });
}
export const observeGrowthDeletion = v1
  .region("us-central1")
  .runWith(authOptions)
  .auth.user()
  .onDelete((u) => fenceGrowthDeletion(u.uid));
export async function cleanDeletedGrowthAccount(account: string) {
  const job = await db().doc(`growthDeletionJobs/${account}`).get(),
    v = job.data();
  if (!v || v.state !== "pending") return false;
  const queries: FirebaseFirestore.Query[] = [
    db()
      .collection("growthSessions")
      .where("linkedAccountSubjectKey", "==", account),
    db()
      .collection("growthIdentityLinks")
      .where("accountSubjectKey", "==", account),
    db().collection("growthEvents").where("accountSubjectKey", "==", account),
    db().collection("growthMemberships").where("subjectKey", "==", account),
    db().collectionGroup("feedbackHistory").where("ownerUid", "==", v.uid),
    db().collection("feedbackCases").where("ownerUid", "==", v.uid),
    db().collection("growthFacts").where("accountSubjectKey", "==", account),
    ...[
      "achievementLedger",
      "achievementAwardHistory",
      "achievementCorrections",
      "achievementSummary",
      "achievementPreferences",
      "badgeAwards",
    ].map((name) => db().collection(`users/${v.uid}/${name}`)),
  ];
  const query = queries[v.phase];
  if (!query) {
    await db().runTransaction(async (tx) => {
      const current = await tx.get(job.ref);
      if (current.data()?.state !== "pending") return;
      tx.delete(db().doc(`growthLearners/${account}`));
      tx.delete(db().doc(`growthAccountRegistrations/${account}`));
      tx.set(
        db().doc(`growthSubjects/${account}`),
        { deletionState: "deleted" },
        { merge: true },
      );
      tx.set(job.ref, {
        account,
        state: "complete",
        completedAt: Date.now(),
        expireAt: expiry(Date.now() + 30 * DAY),
      });
    });
    return false;
  }
  const page = await query.limit(100).get(),
    batch = db().batch();
  for (const d of page.docs) {
    if (v.phase === 0) {
      const browser = d.data().subjectKey;
      batch.set(
        db().doc(`growthSubjects/${browser}`),
        { deletionState: "deleted", revokedAtMs: Date.now() },
        { merge: true },
      );
    }
    if (v.phase === 5) {
      batch.update(d.ref, {
        ownerUid: null,
        body: "",
        rating: null,
        safeRoute: FieldValue.delete(),
        expireAt: expiry(Date.now()),
        redacted: true,
      });
    } else batch.delete(d.ref);
  }
  // Redacted feedback must leave the owner query, including on retries.
  batch.update(job.ref, {
    phase: page.size < 100 ? v.phase + 1 : v.phase,
    updatedAt: Date.now(),
  });
  await batch.commit();
  return true;
}
export const startGrowthDeletion = onDocumentCreated(
  { ...options, document: "growthDeletionJobs/{account}", retry: true },
  async (e) => {
    for (let i = 0; i < 15; i++)
      if (!(await cleanDeletedGrowthAccount(e.params.account))) break;
  },
);

/** Bounded retention fallback; TTL configuration is verified separately before release. */
export async function maintainGrowth() {
  const jobs = await db()
    .collection("growthDeletionJobs")
    .where("state", "==", "pending")
    .limit(10)
    .get();
  for (const j of jobs.docs)
    for (let i = 0; i < 3; i++)
      if (!(await cleanDeletedGrowthAccount(j.id))) break;
  const names = [
    "growthSubjects",
    "growthEvents",
    "growthProjectionFailures",
    "growthFacts",
    "growthApplied",
    "growthMemberships",
    "growthSessions",
    "growthIdentityLinks",
    "growthIngestReceipts",
    "feedbackReceipts",
    "feedbackRate",
    "feedbackCapabilities",
    "growthSnapshots",
    "growthJobs",
    "growthDaily",
    "growthDeletionJobs",
    "leaderboardSnapshots",
  ];
  for (const name of names) {
    const page = await db()
      .collection(name)
      .where("expireAt", "<=", expiry(Date.now()))
      .limit(100)
      .get();
    if (page.empty) continue;
    const batch = db().batch();
    page.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  }
  // Subcollections have their own expiry: deleting a parent never counts as cleanup.
  for (const name of [
    "growthReportRows",
    "achievementRanks",
    "feedbackHistory",
  ]) {
    const page = await db()
      .collectionGroup(name)
      .where("expireAt", "<=", expiry(Date.now()))
      .limit(100)
      .get();
    const own = page.docs.filter((d) =>
      /^(growthReportMembers|leaderboardSnapshots|feedbackCases)\//.test(
        d.ref.path,
      ),
    );
    if (own.length) {
      const b = db().batch();
      own.forEach((d) => b.delete(d.ref));
      await b.commit();
    }
  }
  const cases = await db()
    .collection("feedbackCases")
    .where("expireAt", "<=", expiry(Date.now()))
    .limit(100)
    .get();
  if (cases.size) {
    const b = db().batch();
    cases.docs.forEach((d) => b.delete(d.ref));
    await b.commit();
  }
  const stale = await db()
    .collection("growthLearners")
    .where("activityState", "==", "active")
    .where("lastQualifyingAt", "<", Date.now() - 30 * DAY)
    .limit(100)
    .get();
  if (stale.size) {
    const b = db().batch();
    stale.docs.forEach((d) => b.update(d.ref, { activityState: "inactive" }));
    await b.commit();
  }
}
export const maintainGrowthData = onSchedule(
  { ...options, schedule: "every 60 minutes" },
  maintainGrowth,
);
// Validation remains shared with client contracts; no arbitrary feature strings enter projections.
export const recognizedGrowthFeature = (v: unknown) =>
  growthFeature.safeParse(v).success;

export const observeGrowthRoadmap = onDocumentWritten(
  {
    ...options,
    document: "users/{uid}/studioEnrollments/{version}",
    retry: true,
  },
  async (e) => {
    const before = e.data?.before.data(),
      after = e.data?.after.data();
    if (
      !after ||
      JSON.stringify(before?.nodeStatus) === JSON.stringify(after.nodeStatus) ||
      !after.nodeStatus?.some(
        (n: { status: string }) => n.status !== "NOT_STARTED",
      )
    )
      return;
    await recordGrowthActivity(
      e.params.uid,
      `${e.params.version}:${after.revision}`,
      after.track === "ai-engineer" ? "ai-builder" : "roadmaps",
      after.changedAtMs,
    );
  },
);
export const observeGrowthProject = onDocumentCreated(
  { ...options, document: "studioProjectAttempts/{attemptId}", retry: true },
  async (e) => {
    const v = e.data?.data();
    if (!v || v.status !== "submitted" || typeof v.ownerUid !== "string")
      return;
    await recordGrowthActivity(
      v.ownerUid,
      e.params.attemptId,
      "projects",
      v.atMs,
    );
    if (v.track === "ai-engineer")
      await recordGrowthActivity(
        v.ownerUid,
        e.params.attemptId,
        "ai-builder",
        v.atMs,
      );
  },
);

/** Operational failure count only. Never awards XP or marks a learner active. */
export async function recordGrowthExecutionFailure(
  uid: string,
  requestId: string,
) {
  const raw = await db().doc(`executionOwners/${uid}/jobs/${requestId}`).get();
  let job;
  try {
    job = storedExecutionJob(raw.data(), uid, requestId);
  } catch {
    return;
  }
  if (
    job.state !== "FAILED_INFRA" ||
    job.coordinationOwner !== ATOMIC_COORDINATION_OWNER
  )
    return;
  await recordGrowthActivity(
    uid,
    `infrastructure:${requestId}`,
    "dsa",
    job.changedAtMs,
    "FAILED_INFRA",
  );
}
export const observeGrowthExecutionFailure = onDocumentWritten(
  {
    ...options,
    document: "executionOwners/{uid}/jobs/{requestId}",
    retry: true,
  },
  async (e) => {
    if (
      e.data?.after.data()?.state === "FAILED_INFRA" &&
      e.data.before.data()?.state !== "FAILED_INFRA"
    )
      await recordGrowthExecutionFailure(e.params.uid, e.params.requestId);
  },
);
