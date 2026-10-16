import { getAuth } from "firebase-admin/auth";
import { onSchedule } from "firebase-functions/scheduler";
import { onDocumentWritten } from "firebase-functions/firestore";
import { FieldValue } from "firebase-admin/firestore";
import { db, options, digest } from "./core";
import { authTimeAtOrAfter } from "../../../packages/domain/src/growth";
/** Explicit operator-requested baseline only; page commits and cursor advance atomically. */
export async function advanceGrowthBaseline() {
  const config = await db().doc("growthConfig/current").get(),
    c = config.data();
  if (
    c?.growthEnabled !== true ||
    c.baselineRequested !== true ||
    c.baselineState === "complete"
  )
    return false;
  const token = c.baselineCursor ?? null,
    page = await getAuth().listUsers(100, token ?? undefined);
  return db().runTransaction(async (tx) => {
    const fresh = await tx.get(config.ref),
      v = fresh.data();
    if (
      v?.growthEnabled !== true ||
      v.baselineRequested !== true ||
      (v.baselineCursor ?? null) !== token
    )
      return false;
    const users = page.users.filter(
        (u) => u.providerData.length && !u.disabled,
      ),
      refs = users.flatMap((u) => [
        db().doc(`growthSubjects/${digest({ uid: u.uid })}`),
        db().doc(`growthAccountRegistrations/${digest({ uid: u.uid })}`),
        db().doc(`studioManagementAccess/${u.uid}`),
      ]),
      existing = refs.length ? await tx.getAll(...refs) : [],
      now = Date.now();
    users.forEach((u, i) => {
      const subject = existing[i * 3]!,
        reg = existing[i * 3 + 1]!,
        grant = existing[i * 3 + 2]!,
        created = Date.parse(u.metadata.creationTime),
        excluded =
          subject.data()?.analyticsExcluded === true ||
          grant.data()?.active === true;
      if (subject.data()?.deletionState || reg.exists) return;
      if (!subject.exists)
        tx.create(subject.ref, {
          kind: "account",
          generation: 1,
          createdAt: now,
          analyticsExcluded: excluded,
        });
      tx.create(reg.ref, {
        authCreatedAt: created,
        observedAt: now,
        classification: authTimeAtOrAfter(created, v.collectionStartedAtMs)
          ? "new"
          : "existing",
        source: "unknown",
        generation: subject.data()?.generation ?? 1,
        excluded,
      });
      tx.set(
        db().doc(`growthLearners/${reg.id}`),
        {
          privateUserRef: u.uid,
          displayName: (u.displayName ?? "").slice(0, 80),
          normalizedName: (u.displayName ?? "")
            .toLocaleLowerCase()
            .slice(0, 80),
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
    tx.update(config.ref, {
      baselineCursor: page.pageToken ?? null,
      baselineState: page.pageToken ? "pending" : "complete",
      baselineObserved: (v.baselineObserved ?? 0) + page.users.length,
      baselineUpdatedAt: now,
    });
    return !!page.pageToken;
  });
}
export const collectGrowthBaseline = onSchedule(
  { ...options, schedule: "every 5 minutes" },
  async () => {
    await advanceGrowthBaseline();
  },
);
/** Staff activity must never inflate learner conversion, including old linked browsers. */
export const excludeGrowthStaff = onDocumentWritten(
  { ...options, document: "studioManagementAccess/{uid}", retry: true },
  async (e) => {
    const grant = e.data?.after.data();
    if (!grant?.active) return;
    const account = digest({ uid: e.params.uid });
    await db().runTransaction(async (tx) => {
      const subject = await tx.get(db().doc(`growthSubjects/${account}`)),
        registration = await tx.get(
          db().doc(`growthAccountRegistrations/${account}`),
        );
      if (!subject.exists || subject.data()?.analyticsExcluded) return;
      const links = await tx.get(
        db()
          .collection("growthSessions")
          .where("accountSubjectKey", "==", account)
          .limit(100),
      );
      tx.update(subject.ref, { analyticsExcluded: true });
      if (registration.exists) tx.update(registration.ref, { excluded: true });
      for (const link of links.docs)
        tx.set(
          db().doc(`growthSubjects/${link.data().subjectKey}`),
          { analyticsExcluded: true },
          { merge: true },
        );
      tx.set(
        db().doc("growthHealth/privacy"),
        { epoch: FieldValue.increment(1), changedAt: Date.now() },
        { merge: true },
      );
    });
  },
);
