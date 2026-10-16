import { onCall, HttpsError } from "firebase-functions/https";
import { onDocumentCreated } from "firebase-functions/firestore";
import { z } from "zod";
import { onSchedule } from "firebase-functions/scheduler";
import {
  growthSessionInput,
  growthIngest,
  sessionCommand,
} from "../../../packages/contracts/src/growth";
import { utcDay } from "../../../packages/domain/src/achievements";
import { authTimeAtOrAfter } from "../../../packages/domain/src/growth";
import {
  db,
  options,
  parse,
  attested,
  actor,
  enabled,
  digest,
  token,
  tokenKey,
  expiry,
  DAY,
  rate,
  commandReceipt,
  finish,
  liveSubject,
} from "./core";
import type { Transaction } from "firebase-admin/firestore";
export async function session(
  tx: Transaction,
  cap: string,
  allowRevoked = false,
) {
  const key = tokenKey("growth", cap),
    ref = db().doc(`growthSessions/${key}`),
    s = await tx.get(ref),
    v = s.data();
  if (!v || (!allowRevoked && (v.expiresAtMs <= Date.now() || v.revoked)))
    throw new HttpsError("permission-denied", "Session expired.");
  if (!allowRevoked) await liveSubject(tx, v.subjectKey, v.generation);
  if (v.accountSubjectKey && !allowRevoked)
    await liveSubject(tx, v.accountSubjectKey);
  return { ref, value: v };
}
export const createGrowthSession = onCall(options, async (r) => {
  attested(r);
  const q = parse(growthSessionInput, r.data),
    cap = token("growth", q.requestId),
    key = tokenKey("growth", cap),
    ref = db().doc(`growthSessions/${key}`),
    subjectKey = digest({ browser: q.browserNonce });
  return db().runTransaction(async (tx) => {
    const config = await enabled(tx, "growth"),
      old = await tx.get(ref),
      subject = await liveSubject(tx, subjectKey);
    if (old.exists) {
      if (
        old.data()!.fingerprint !== digest(q) ||
        old.data()!.revoked ||
        old.data()!.expiresAtMs <= Date.now()
      )
        throw new HttpsError("failed-precondition", "Session unavailable.");
      return {
        schemaVersion: 1,
        sessionCapability: cap,
        expiresAt: old.data()!.expiresAtMs,
        collectionStartedAt: config.startedAt,
      };
    }
    const tick = await rate(tx, "growth-session", subjectKey, 10),
      global = await rate(tx, "growth-session", "global", 300),
      now = Date.now();
    if (!subject.value)
      tx.create(subject.ref, {
        kind: "browser",
        generation: 1,
        createdAt: now,
        source: q.source,
        expireAt: expiry(now + 120 * DAY),
      });
    else tx.update(subject.ref, { expireAt: expiry(now + 120 * DAY) });
    tx.create(ref, {
      subjectKey,
      generation: subject.value?.generation ?? 1,
      accountSubjectKey: null,
      source: subject.value?.source ?? q.source,
      medium: q.medium,
      consentVersion: q.consentVersion,
      startedAt: now,
      expiresAtMs: now + 30 * 60000,
      revoked: false,
      fingerprint: digest(q),
      expireAt: expiry(now + 45 * DAY),
    });
    tick();
    global();
    return {
      schemaVersion: 1,
      sessionCapability: cap,
      expiresAt: now + 30 * 60000,
      collectionStartedAt: config.startedAt,
    };
  });
});
export const ingestGrowthEvents = onCall(options, async (r) => {
  attested(r);
  const q = parse(growthIngest, r.data);
  if (Buffer.byteLength(JSON.stringify(q)) > 32768)
    throw new HttpsError("invalid-argument", "Batch too large.");
  return db().runTransaction(async (tx) => {
    await enabled(tx, "growth");
    const s = await session(tx, q.sessionCapability),
      receipt = await commandReceipt(
        tx,
        "growthIngestReceipts",
        s.ref.id,
        q.requestId,
        q.events,
      );
    if (receipt.result) return receipt.result;
    // Ten fixed partitions preserve the 1,000/minute ceiling without a single
    // hot transaction document. Unused capacity is deliberately not borrowed.
    const admissionPartition = parseInt(s.ref.id.slice(0, 8), 16) % 10;
    const tick = await rate(tx, "growth-ingest", s.ref.id, 20),
      global = await rate(
        tx,
        "growth-ingest",
        `partition-${admissionPartition}`,
        100,
      ),
      refs = q.events.map((e) =>
        db().doc(
          `growthEvents/${digest({ session: s.ref.id, eventId: e.eventId })}`,
        ),
      ),
      prior = await tx.getAll(...refs),
      now = Date.now();
    const accepted: string[] = [],
      rejected: { eventId: string; reason: string }[] = [];
    q.events.forEach((e, i) => {
      const old = prior[i]!.data();
      if (old && old.payloadDigest !== digest(e)) {
        rejected.push({ eventId: e.eventId, reason: "CONFLICT" });
        return;
      }
      if (
        e.clientAtMs !== undefined &&
        (e.clientAtMs > now + 60000 || e.clientAtMs < now - 5 * 60000)
      ) {
        rejected.push({ eventId: e.eventId, reason: "EXPIRED" });
        return;
      }
      accepted.push(e.eventId);
      if (!old)
        tx.create(refs[i]!, {
          ...e,
          sessionId: s.ref.id,
          subjectKey: s.value.subjectKey,
          subjectGeneration: s.value.generation,
          accountSubjectKey: s.value.accountSubjectKey,
          source: s.value.source,
          sourceKind: "client",
          occurredAt: now,
          receivedAt: now,
          payloadDigest: digest(e),
          expireAt: expiry(now + 45 * DAY),
        });
    });
    tick();
    global();
    return finish(
      tx,
      receipt,
      {
        schemaVersion: 1,
        acceptedEventIds: accepted,
        rejected,
        committedAt: now,
      },
      45,
    );
  });
});
export const linkGrowthAccount = onCall(options, async (r) => {
  const user = await actor(r),
    q = parse(sessionCommand, r.data),
    accountSubjectKey = digest({ uid: user.uid });
  return db().runTransaction(async (tx) => {
    const config = await enabled(tx, "growth"),
      s = await session(tx, q.sessionCapability),
      subject = await liveSubject(tx, accountSubjectKey);
    if (
      s.value.accountSubjectKey &&
      s.value.accountSubjectKey !== accountSubjectKey
    )
      throw new HttpsError(
        "failed-precondition",
        "Start a new session after changing account.",
      );
    const rec = await commandReceipt(
        tx,
        "growthIngestReceipts",
        s.ref.id,
        q.requestId,
        { accountSubjectKey, operation: "link" },
      ),
      regRef = db().doc(`growthAccountRegistrations/${accountSubjectKey}`),
      reg = await tx.get(regRef),
      now = Date.now(),
      created = Date.parse(user.metadata.creationTime),
      newAccount = authTimeAtOrAfter(created, config.startedAt);
    const staffGrant = await tx.get(
      db().doc(`studioManagementAccess/${user.uid}`),
    );
    const excluded =
      staffGrant.data()?.active === true ||
      subject.value?.analyticsExcluded === true;
    const learner = await tx.get(
      db().doc(`growthLearners/${accountSubjectKey}`),
    );
    const browser = await tx.get(
      db().doc(`growthSubjects/${s.value.subjectKey}`),
    );
    if (rec.result) return rec.result;
    if (!subject.value)
      tx.create(subject.ref, {
        kind: "account",
        generation: 1,
        createdAt: now,
      });
    const cohortEligible =
      !browser.data()?.primaryAccount ||
      browser.data()?.primaryAccount === accountSubjectKey;
    if (cohortEligible)
      tx.set(
        browser.ref,
        { primaryAccount: accountSubjectKey },
        { merge: true },
      );
    const classification = reg.exists
      ? reg.data()!.classification
      : newAccount
        ? "new"
        : "existing";
    if (!reg.exists)
      tx.create(regRef, {
        authCreatedAt: created,
        observedAt: now,
        classification,
        excluded,
        sourceLinkId: s.ref.id,
        source: s.value.source,
        browserFirstAt: browser.data()?.createdAt ?? now,
        browserSubjectKey: s.value.subjectKey,
        browserCohortEligible: cohortEligible,
        generation: 1,
      });
    else if (!reg.data()!.sourceLinkId)
      tx.update(regRef, {
        sourceLinkId: s.ref.id,
        source: s.value.source,
        browserFirstAt: browser.data()?.createdAt ?? now,
        browserSubjectKey: s.value.subjectKey,
        browserCohortEligible: cohortEligible,
      });
    tx.set(
      subject.ref,
      { activeSessionId: s.ref.id, analyticsExcluded: excluded },
      { merge: true },
    );
    if (excluded)
      tx.set(browser.ref, { analyticsExcluded: true }, { merge: true });
    if (reg.exists && excluded) tx.update(reg.ref, { excluded: true });
    tx.update(s.ref, {
      accountSubjectKey,
      linkedAccountSubjectKey: accountSubjectKey,
    });
    tx.set(db().doc(`growthIdentityLinks/${s.ref.id}`), {
      accountSubjectKey,
      linkedAt: now,
      consentVersion: "v1",
      expireAt: expiry(now + 45 * DAY),
    });
    tx.set(
      db().doc(`growthLearners/${accountSubjectKey}`),
      {
        privateUserRef: user.uid,
        normalizedName: (user.displayName ?? "")
          .toLocaleLowerCase()
          .slice(0, 80),
        displayName: (user.displayName ?? "").slice(0, 80),
        joinedAt: created,
        firstObservedAt: reg.data()?.observedAt ?? now,
        scopeKey: "global",
        source: s.value.source,
        ...(!learner.exists
          ? { country: null, countrySource: null, activityState: "inactive" }
          : {}),
      },
      { merge: true },
    );
    return finish(
      tx,
      rec,
      {
        schemaVersion: 1,
        linked: true,
        registrationClassification: classification,
        linkedAt: now,
      },
      45,
    );
  });
});
export const revokeGrowthSession = onCall(options, async (r) => {
  attested(r);
  const q = parse(sessionCommand, r.data);
  return db().runTransaction(async (tx) => {
    const s = await session(tx, q.sessionCapability, true);
    const now = Date.now();
    tx.update(s.ref, {
      revoked: true,
      revokedAt: s.value.revokedAt ?? now,
      accountSubjectKey: null,
    });
    tx.set(
      db().doc(`growthIdentityLinks/${s.ref.id}`),
      { closedAt: now },
      { merge: true },
    );
    return { schemaVersion: 1, revokedAt: s.value.revokedAt ?? now };
  });
});
/** Client intent never becomes a verified result or an activation. */
export async function projectGrowthEvent(id: string) {
  const ref = db().doc(`growthEvents/${id}`);
  return db().runTransaction(async (tx) => {
    const config = await tx.get(db().doc("growthConfig/current"));
    if (config.data()?.growthEnabled !== true) return;
    const event = await tx.get(ref),
      e = event.data();
    if (!e || e.invalidated || e.expireAt.toMillis() <= Date.now()) return;
    const appliedRef = db().doc(`growthApplied/v1_${id}`),
      done = await tx.get(appliedRef);
    if (done.exists) return;
    const subject = await tx.get(db().doc(`growthSubjects/${e.subjectKey}`));
    let valid =
      !!subject.exists &&
      !subject.data()!.revokedAtMs &&
      !subject.data()!.deletionState &&
      !subject.data()!.analyticsExcluded &&
      subject.data()!.generation === e.subjectGeneration;
    if (e.accountSubjectKey) {
      const a = await tx.get(db().doc(`growthSubjects/${e.accountSubjectKey}`));
      valid =
        valid &&
        a.exists &&
        !a.data()!.deletionState &&
        !a.data()!.analyticsExcluded &&
        !a.data()!.revokedAtMs;
    }
    if (e.sessionId) {
      const s = await tx.get(db().doc(`growthSessions/${e.sessionId}`));
      valid = valid && s.exists && !s.data()!.revoked;
    }
    if (!valid) {
      tx.create(appliedRef, {
        outcome: "rejected",
        appliedAt: Date.now(),
        expireAt: expiry(Date.now() + 120 * DAY),
      });
      return;
    }
    const day = utcDay(e.occurredAt),
      scopes = ["global", e.feature],
      subjectKey = e.accountSubjectKey ?? e.subjectKey,
      memberRefs = scopes.map((scope) =>
        db().doc(
          `growthMemberships/${digest({ scope, day, subjectKey: e.subjectKey })}`,
        ),
      ),
      members = await tx.getAll(...memberRefs);
    const active =
        e.sourceKind === "server" &&
        [
          "activation",
          "solve",
          "ACCEPTED",
          "WRONG_ANSWER",
          "TIME_LIMIT",
          "MEMORY_LIMIT",
          "COMPILE_ERROR",
          "RUNTIME_ERROR",
        ].includes(e.kind),
      accountRefs =
        active && e.accountSubjectKey
          ? scopes.map((scope) =>
              db().doc(
                `growthMemberships/${digest({ scope, day, subjectKey })}`,
              ),
            )
          : [],
      accounts = accountRefs.length ? await tx.getAll(...accountRefs) : [];
    const counters = scopes.map((scope) =>
      db().doc(
        `growthDaily/${day}_${scope}_${e.kind}_${parseInt(id.slice(0, 2), 16) % 8}`,
      ),
    );
    const counts = await tx.getAll(...counters),
      now = Date.now();
    // Keep the privacy fence for as long as its report memberships survive.
    if (subject.data()!.kind === "browser")
      tx.update(subject.ref, { expireAt: expiry(now + 120 * DAY) });
    for (let i = 0; i < memberRefs.length; i++) {
      const old = members[i]!.data();
      tx.set(
        memberRefs[i]!,
        {
          scopeKey: scopes[i],
          day,
          subjectKey: e.subjectKey,
          kind: "visitor",
          source: e.source,
          firstVisit: subject.data()!.createdAt,
          firstAt: Math.min(old?.firstAt ?? e.occurredAt, e.occurredAt),
          lastAt: Math.max(old?.lastAt ?? 0, e.occurredAt),
          expireAt: expiry(now + 120 * DAY),
        },
        { merge: true },
      );
      const c = counts[i]!.data();
      tx.set(counters[i]!, {
        scopeKey: scopes[i],
        day,
        kind: e.kind,
        count: Number(c?.count ?? 0) + 1,
        lastAt: e.occurredAt,
        expireAt: expiry(now + 395 * DAY),
      });
    }
    for (let i = 0; i < accountRefs.length; i++)
      tx.set(
        accountRefs[i]!,
        {
          scopeKey: scopes[i],
          day,
          subjectKey,
          kind: "active",
          source: e.source,
          firstAt: Math.min(
            accounts[i]!.data()?.firstAt ?? e.occurredAt,
            e.occurredAt,
          ),
          solveAt: ["solve", "ACCEPTED"].includes(e.kind)
            ? Math.min(
                accounts[i]!.data()?.solveAt ?? e.occurredAt,
                e.occurredAt,
              )
            : (accounts[i]!.data()?.solveAt ?? null),
          solve:
            ["solve", "ACCEPTED"].includes(e.kind) ||
            accounts[i]!.data()?.solve === true,
          expireAt: expiry(now + 120 * DAY),
        },
        { merge: true },
      );
    tx.create(db().doc(`growthFacts/${id}`), {
      feature: e.feature,
      kind: e.kind,
      sourceKind: e.sourceKind,
      subjectKey: e.subjectKey,
      accountSubjectKey: e.accountSubjectKey ?? null,
      active,
      occurredAt: e.occurredAt,
      day,
      expireAt: expiry(now + 120 * DAY),
    });
    tx.set(
      db().doc("growthHealth/projection"),
      { lastAppliedAt: now, eventLagMs: Math.max(0, now - e.receivedAt) },
      { merge: true },
    );
    tx.create(appliedRef, {
      outcome: "applied",
      appliedAt: now,
      expireAt: expiry(now + 120 * DAY),
    });
  });
}
/** Bounded retry metadata; never persist exception messages or event contents. */
export async function projectGrowthEventSafely(
  id: string,
  project = projectGrowthEvent,
) {
  const ref = db().doc(`growthProjectionFailures/${id}`),
    prior = (await ref.get()).data();
  if (prior?.state === "failed") return true;
  if (prior?.retryAt > Date.now()) return false;
  try {
    await project(id);
    if (prior) await ref.delete();
    return true;
  } catch {
    await db().runTransaction(async (tx) => {
      const d = await tx.get(ref),
        event = await tx.get(db().doc(`growthEvents/${id}`)),
        attempts = (d.data()?.attempts ?? 0) + 1;
      tx.set(ref, {
        attempts,
        state: attempts >= 5 ? "failed" : "pending",
        reason: "PROJECTION_ERROR",
        feature: event.data()?.feature ?? "unknown",
        retryAt: Date.now() + Math.min(300000, 1000 * 2 ** attempts),
        expireAt: expiry(Date.now() + 120 * DAY),
      });
    });
    return false;
  }
}
export const projectGrowthEvents = onDocumentCreated(
  { ...options, document: "growthEvents/{eventId}", retry: true },
  async (e) => {
    await projectGrowthEventSafely(e.params.eventId);
  },
);
export const growthEmptyRequest = z.object({}).strict();

/** Reconcile a bounded page independently of trigger delivery. Checkpoint follows projection. */
export async function reconcileGrowthProjection() {
  const config = (await db().doc("growthConfig/current").get()).data();
  if (config?.growthEnabled !== true) return false;
  const ref = db().doc("growthHealth/reconciliation"),
    state = (await ref.get()).data();
  const through = state?.scanUntil ?? Date.now() - 120000;
  let query = db()
    .collection("growthEvents")
    .where(
      "receivedAt",
      ">=",
      state?.throughReceivedAt ?? config.collectionStartedAtMs,
    )
    .where("receivedAt", "<=", through)
    .orderBy("receivedAt")
    .orderBy("__name__");
  if (state?.cursor) query = query.startAfter(...state.cursor);
  const page = await query.limit(50).get();
  for (const event of page.docs)
    // Leave the checkpoint in place and stop this invocation during backoff.
    if (!(await projectGrowthEventSafely(event.id))) return false;
  const complete = page.size < 50;
  await db().runTransaction(async (tx) => {
    const current = (await tx.get(ref)).data();
    if ((current?.revision ?? 0) !== (state?.revision ?? 0)) return;
    tx.set(ref, {
      revision: (state?.revision ?? 0) + 1,
      throughReceivedAt: complete
        ? through
        : (state?.throughReceivedAt ?? config.collectionStartedAtMs),
      scanUntil: complete ? null : through,
      cursor: complete
        ? null
        : [page.docs.at(-1)!.data().receivedAt, page.docs.at(-1)!.id],
      checkedAt: Date.now(),
    });
  });
  return !complete;
}
/** Drain several committed pages without consuming the whole function timeout. */
export async function drainGrowthProjection(
  advance = reconcileGrowthProjection,
  now = Date.now,
) {
  const deadline = now() + 40000;
  let pages = 0;
  while (pages < 20 && now() < deadline) {
    pages++;
    if (!(await advance())) return { pages, stopped: "settled" as const };
  }
  return { pages, stopped: pages === 20 ? "page-limit" : "time-budget" };
}
export const reconcileGrowthEvents = onSchedule(
  { ...options, schedule: "every 5 minutes" },
  async () => {
    await drainGrowthProjection();
  },
);
