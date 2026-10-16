import { prepareGrowthRetraction } from "../growth/corrections";
import { matchesRetainedAttempt } from "./evidence";
import { getAuth } from "firebase-admin/auth";
import { FieldValue } from "firebase-admin/firestore";
import { onDocumentWritten } from "firebase-functions/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { z } from "zod";
import publicArtifacts from "../execution/public-artifacts.generated.json";
import { parseDsaPublicArtifact } from "../../../packages/contracts/src/dsa-public";
import { storedExecutionJob } from "../execution/ledger";
import { budgetDispatchId } from "../execution/budget";
import { certificateSchema, metadataHash } from "../execution/proofs";
import { ATOMIC_COORDINATION_OWNER } from "../execution/ownership";
import {
  BADGES,
  XP,
  emptySummary,
  nextAward,
  preferenceInput,
  weekStart,
  utcDay,
  type AchievementSummary,
} from "../../../packages/domain/src/achievements";
import {
  db,
  options,
  actor,
  enabled,
  parse,
  digest,
  expiry,
  DAY,
  commandReceipt,
  finish,
  liveSubject,
  rate,
  eventSession,
} from "../growth/core";
const artifacts = new Map(
  (publicArtifacts.artifacts as unknown[]).map((v) => {
    const a = parseDsaPublicArtifact(v);
    return [a.revision, a] as const;
  }),
);
export async function awardSubmission(uid: string, requestId: string) {
  if (
    !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) ||
    !z.string().uuid().safeParse(requestId).success
  )
    return;
  const authUser = await getAuth()
    .getUser(uid)
    .catch(() => null);
  if (!authUser || authUser.disabled) return;
  return db().runTransaction(async (tx) => {
    const featureConfig = await tx.get(db().doc("growthConfig/current"));
    if (featureConfig.data()?.achievementsEnabled !== true) return;
    const account = digest({ uid }),
      subjectDoc = await tx.get(db().doc(`growthSubjects/${account}`)),
      subject = { ref: subjectDoc.ref, value: subjectDoc.data() };
    if (subject.value?.deletionState || subject.value?.revokedAtMs) return;
    const dispatch = budgetDispatchId({ ownerUid: uid, requestId }),
      [sub, j, r] = await tx.getAll(
        db().doc(`users/${uid}/submissions/${requestId}`),
        db().doc(`executionOwners/${uid}/jobs/${requestId}`),
        db().doc(`executionResults/${dispatch}`),
      );
    if (!sub!.exists || !j!.exists || !r!.exists) return;
    const job = storedExecutionJob(j!.data(), uid, requestId),
      value = sub!.data()!,
      record = r!.data()!,
      cp = certificateSchema.safeParse(record.certificate),
      artifact = artifacts.get(job.binding.problemRevision);
    if (
      !cp.success ||
      !artifact ||
      job.state !== "EVALUATED" ||
      job.mode !== "submit" ||
      job.verdict !== "ACCEPTED" ||
      value.verdict !== job.verdict ||
      value.ownerUid !== uid ||
      value.problemRevision !== job.binding.problemRevision ||
      value.sourceHash !== job.binding.sourceHash
    )
      return;
    const attempt = await tx.get(db().doc(`executionAttempts/${dispatch}`));
    if (!matchesRetainedAttempt(attempt.data(), job, cp.data)) return;
    const c = cp.data,
      proof = await tx.get(
        db().doc(`executionProofs/${record.certificateHash}`),
      );
    if (
      job.coordinationOwner !== ATOMIC_COORDINATION_OWNER ||
      record.format !== "v1" ||
      record.certificateHash !==
        metadataHash({ kind: "CERTIFICATE", data: c }) ||
      c.dispatchId !== dispatch ||
      c.sourceHash !== job.binding.sourceHash ||
      c.result.kind !== "EVALUATED" ||
      c.result.verdict !== job.verdict ||
      proof.data()?.coordinationOwner !== ATOMIC_COORDINATION_OWNER ||
      proof.data()?.kind !== "CERTIFICATE" ||
      metadataHash(proof.data()?.data) !== metadataHash(c)
    )
      return;
    const rulesRef = db().doc("achievementRules/v1"),
      rules = await tx.get(rulesRef);
    const rulesValue = {
      version: "v1",
      xp: XP,
      badges: BADGES,
      periodTimezone: "UTC",
      canonicalAward: "first-trusted-accepted",
    };
    const rulesDigest = digest(rulesValue);
    if (rules.exists && rules.data()!.digest !== rulesDigest)
      throw new HttpsError(
        "failed-precondition",
        "Achievement rules changed without a new version.",
      );
    const difficulty = artifact.difficulty.toLowerCase() as keyof typeof XP;
    if (!(difficulty in XP)) return;
    const key = digest({ canonicalProblemId: artifact.slug }),
      awardRef = db().doc(`users/${uid}/achievementLedger/${key}`),
      summaryRef = db().doc(`users/${uid}/achievementSummary/current`),
      [prior, summary, preferences, config] = await tx.getAll(
        awardRef,
        summaryRef,
        db().doc(`users/${uid}/achievementPreferences/current`),
        db().doc("growthConfig/current"),
      );
    if (prior!.exists && prior!.data()!.state !== "corrected") return;
    if (prior!.data()?.sourceSubmissionKey === requestId) return;
    const now = Date.now(),
      at = job.changedAtMs;
    if (at < config!.data()!.collectionStartedAtMs || at > now) return;
    const previous = (summary!.data() ?? emptySummary()) as AchievementSummary,
      next = nextAward(previous, difficulty, [artifact.topic], at),
      periods = { ...(summary!.data()?.periods ?? {}) };
    for (const p of [
      `week:${weekStart(at)}`,
      `month:${utcDay(at).slice(0, 7)}`,
    ])
      periods[p] = (periods[p] ?? 0) + XP[difficulty];
    const badges = next.badges.filter((id) => !previous.badges.includes(id)),
      badgeRefs = badges.map((id) =>
        db().doc(`users/${uid}/badgeAwards/${id}`),
      ),
      oldBadges = badgeRefs.length ? await tx.getAll(...badgeRefs) : [];
    if (!subject.value)
      tx.create(subject.ref, {
        kind: "account",
        generation: 1,
        createdAt: now,
      });
    if (!rules.exists)
      tx.create(rulesRef, {
        ...rulesValue,
        digest: rulesDigest,
        frozenAt: now,
      });
    const award = {
      ruleVersion: "v1",
      canonicalProblemId: artifact.slug,
      sourceSubmissionKey: requestId,
      evidenceKind: "TRUSTED_SUBMISSION",
      difficultyAtAward: difficulty,
      deltaXP: XP[difficulty],
      effectiveAt: at,
      appliedAt: now,
      correctionOf: null,
      state: "awarded",
      sourceHash: job.binding.sourceHash,
      problemRevision: job.binding.problemRevision,
      topicAtAward: artifact.topic,
      sourceDigest: metadataHash(c),
    };
    tx.set(awardRef, award);
    tx.create(
      db().doc(
        `users/${uid}/achievementAwardHistory/${digest({ key, requestId })}`,
      ),
      { ...award, canonicalAwardKey: key },
    );
    tx.set(summaryRef, {
      ...next,
      periods: Object.fromEntries(
        Object.entries(periods).filter(([p]) =>
          p.startsWith("month:")
            ? p.slice(6) >= utcDay(now - 395 * DAY).slice(0, 7)
            : p.slice(5) >= utcDay(now - 120 * DAY),
        ),
      ),
    });
    badges.forEach((id, i) => {
      if (!oldBadges[i]!.exists)
        tx.create(badgeRefs[i]!, {
          badgeId: id,
          ruleVersion: "v1",
          earnedAt: at,
          ruleScope: "lifetime",
          sourceKey: key,
        });
    });
    tx.set(
      db().doc(`growthLearners/${account}`),
      {
        privateUserRef: uid,
        derivedXP: next.xp,
        verifiedSolves: next.solves,
        lastQualifyingAt: Math.max(subject.value?.lastQualifyingAt ?? 0, at),
        activityState: "active",
        tracks: FieldValue.arrayUnion("dsa"),
        country: preferences!.data()?.country ?? null,
        countrySource: preferences!.data()?.country ? "self_reported" : null,
      },
      { merge: true },
    );
    return { xp: next.xp, badges };
  });
}
export const awardDsaAchievement = onDocumentWritten(
  { ...options, document: "users/{uid}/submissions/{requestId}", retry: true },
  async (e) => {
    const before = e.data?.before.data(),
      after = e.data?.after.data();
    if (
      before?.verdict &&
      (!after ||
        after.verdict !== before.verdict ||
        after.sourceHash !== before.sourceHash ||
        after.problemRevision !== before.problemRevision)
    )
      await correctAchievement(e.params.uid, e.params.requestId);
    else if (after) {
      await recordTrustedEvaluation(e.params.uid, e.params.requestId);
      if (after.verdict === "ACCEPTED")
        await awardSubmission(e.params.uid, e.params.requestId);
    }
  },
);
export const getOwnAchievements = onCall(options, async (r) => {
  const u = await actor(r);
  parse(z.object({}).strict(), r!.data ?? {});
  return db().runTransaction(async (tx) => {
    await enabled(tx, "achievements");
    await liveSubject(tx, digest({ uid: u.uid }));
    const [summary, preferences] = await tx.getAll(
      db().doc(`users/${u.uid}/achievementSummary/current`),
      db().doc(`users/${u.uid}/achievementPreferences/current`),
    );
    const corrections = await tx.get(
      db()
        .collection(`users/${u.uid}/achievementCorrections`)
        .orderBy("appliedAt", "desc")
        .limit(10),
    );
    const tick = await rate(tx, "achievements-read", u.uid, 60);
    tick();
    const s = summary!.data() ?? emptySummary();
    return {
      schemaVersion: 1,
      adjustments: corrections.docs.map((d) => ({
        deltaXP: d.data().deltaXP,
        at: d.data().appliedAt,
      })),
      xp: s.xp,
      solves: s.solves,
      topics: s.topics,
      badges: BADGES.map((b) => ({
        ...b,
        earned: s.badges.includes(b.id),
        progress: Math.min(
          b.target,
          s.badges.includes(b.id)
            ? b.target
            : b.kind === "solves"
              ? s.solves
              : b.kind === "topics"
                ? s.topics.length
                : (s.weeks[weekStart(Date.now())] ?? []).length,
        ),
      })),
      pending: s.pending,
      asOf: s.asOf,
      rulesVersion: "v1",
      preferences: preferences!.data() ?? {
        publicParticipation: false,
        publicName: null,
        country: null,
        displayCountry: false,
        revision: 0,
      },
    };
  });
});
export const changeAchievementPreferences = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(preferenceInput, r!.data),
    ref = db().doc(`users/${u.uid}/achievementPreferences/current`);
  return db().runTransaction(async (tx) => {
    await enabled(tx, "achievements");
    await liveSubject(tx, digest({ uid: u.uid }));
    const rec = await commandReceipt(
        tx,
        "growthIngestReceipts",
        u.uid,
        q.requestId,
        q,
      ),
      s = await tx.get(ref);
    if (rec.result) return rec.result;
    if ((s.data()?.revision ?? 0) !== q.expectedRevision)
      throw new HttpsError(
        "aborted",
        "Preferences changed. Reload before saving.",
      );
    const tick = await rate(tx, "achievement-preferences", u.uid, 20),
      value = {
        ...q.input,
        revision: q.expectedRevision + 1,
        changedAt: Date.now(),
      };
    tx.set(ref, value);
    tx.set(
      db().doc(`growthLearners/${digest({ uid: u.uid })}`),
      {
        country: q.input.country,
        countrySource: q.input.country ? "self_reported" : null,
      },
      { merge: true },
    );
    tick();
    return finish(tx, rec, { schemaVersion: 1, preferences: value }, 45);
  });
});

/** A source correction is authoritative only when persisted submission evidence changes. */
export async function correctAchievement(uid: string, requestId: string) {
  return db().runTransaction(async (tx) => {
    const account = digest({ uid }),
      subject = await tx.get(db().doc(`growthSubjects/${account}`));
    if (subject.data()?.deletionState) return;
    const source = await tx.get(
      db().doc(`users/${uid}/submissions/${requestId}`),
    );
    const ledger = await tx.get(
      db().collection(`users/${uid}/achievementLedger`).limit(501),
    );
    if (ledger.size > 500) throw Error("ACHIEVEMENT_REBUILD_BUDGET");
    const affected = ledger.docs.find(
      (d) =>
        d.data().sourceSubmissionKey === requestId &&
        d.data().state === "awarded",
    );
    if (!affected) {
      const prior = await tx.get(
        db().doc(`growthEvents/${digest({ evaluation: account, requestId })}`),
      );
      if (prior.data()?.invalidated) return;
      const retract = await prepareGrowthRetraction(tx, uid, requestId);
      retract();
      tx.set(
        db().doc("growthHealth/privacy"),
        { epoch: FieldValue.increment(1), changedAt: Date.now() },
        { merge: true },
      );
      return;
    }
    const old = affected.data();
    if (
      source.exists &&
      source.data()!.verdict === "ACCEPTED" &&
      source.data()!.problemRevision === old.problemRevision &&
      source.data()!.sourceHash === old.sourceHash
    )
      return;
    const summaryRef = db().doc(`users/${uid}/achievementSummary/current`),
      current = await tx.get(summaryRef),
      badges = await tx.get(db().collection(`users/${uid}/badgeAwards`));
    let next = emptySummary();
    const periods: Record<string, number> = {};
    const active = ledger.docs
      .filter((d) => d.id !== affected.id && d.data().state === "awarded")
      .sort((a, b) => a.data().effectiveAt - b.data().effectiveAt);
    for (const d of active) {
      const v = d.data();
      next = nextAward(
        next,
        v.difficultyAtAward,
        [v.topicAtAward],
        v.effectiveAt,
      );
      for (const p of [
        `week:${weekStart(v.effectiveAt)}`,
        `month:${utcDay(v.effectiveAt).slice(0, 7)}`,
      ])
        periods[p] = (periods[p] ?? 0) + v.deltaXP;
    }
    const retract = await prepareGrowthRetraction(tx, uid, requestId);
    const now = Date.now();
    retract();
    tx.update(affected.ref, { state: "corrected", correctedAt: now });
    tx.create(
      db().doc(
        `users/${uid}/achievementCorrections/${digest({ requestId, source: old.sourceDigest })}`,
      ),
      {
        correctionOf: affected.id,
        deltaXP: -old.deltaXP,
        reason: "SOURCE_CHANGED",
        appliedAt: now,
      },
    );
    tx.set(summaryRef, {
      ...next,
      revision: (current.data()?.revision ?? 0) + 1,
      asOf: now,
      periods,
    });
    for (const d of badges.docs)
      if (!next.badges.includes(d.id)) tx.delete(d.ref);
    tx.set(
      db().doc(`growthLearners/${account}`),
      { derivedXP: next.xp, verifiedSolves: next.solves },
      { merge: true },
    );
    tx.set(
      db().doc("growthHealth/privacy"),
      { epoch: FieldValue.increment(1), changedAt: now },
      { merge: true },
    );
  });
}

/** All evaluation counts come from retained certificates, regardless of XP eligibility. */
export async function recordTrustedEvaluation(uid: string, requestId: string) {
  if (
    !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) ||
    !z.string().uuid().safeParse(requestId).success
  )
    return;
  const user = await getAuth()
    .getUser(uid)
    .catch(() => null);
  if (!user || user.disabled) return;
  return db().runTransaction(async (tx) => {
    const account = digest({ uid }),
      dispatch = budgetDispatchId({ ownerUid: uid, requestId });
    const [config, subject, sub, j, r, reg] = await tx.getAll(
      db().doc("growthConfig/current"),
      db().doc(`growthSubjects/${account}`),
      db().doc(`users/${uid}/submissions/${requestId}`),
      db().doc(`executionOwners/${uid}/jobs/${requestId}`),
      db().doc(`executionResults/${dispatch}`),
      db().doc(`growthAccountRegistrations/${account}`),
    );
    const c = config!.data(),
      s = subject!.data();
    if (
      c?.growthEnabled !== true ||
      !s ||
      s.deletionState ||
      s.revokedAtMs ||
      !s.activeSessionId ||
      !j!.exists ||
      !r!.exists ||
      !sub!.exists ||
      !reg!.exists
    )
      return;
    const job = storedExecutionJob(j!.data(), uid, requestId),
      record = r!.data()!,
      cert = certificateSchema.safeParse(record.certificate),
      submission = sub!.data()!,
      artifact = artifacts.get(job.binding.problemRevision);
    if (
      !cert.success ||
      !artifact ||
      job.coordinationOwner !== ATOMIC_COORDINATION_OWNER ||
      job.mode !== "submit" ||
      job.state !== "EVALUATED" ||
      job.verdict !== submission.verdict ||
      submission.ownerUid !== uid ||
      submission.sourceHash !== job.binding.sourceHash ||
      submission.problemRevision !== job.binding.problemRevision ||
      record.certificateHash !==
        metadataHash({ kind: "CERTIFICATE", data: cert.data }) ||
      cert.data.dispatchId !== dispatch ||
      cert.data.sourceHash !== job.binding.sourceHash ||
      cert.data.result.kind !== "EVALUATED" ||
      cert.data.result.verdict !== job.verdict
    )
      return;
    const attempt = await tx.get(db().doc(`executionAttempts/${dispatch}`));
    if (!matchesRetainedAttempt(attempt.data(), job, cert.data)) return;
    const link = await eventSession(
      tx,
      account,
      s.activeSessionId,
      job.changedAtMs,
    );
    const [proof, prior] = await tx.getAll(
      db().doc(`executionProofs/${record.certificateHash}`),
      db().doc(`growthEvents/${digest({ evaluation: account, requestId })}`),
    );
    const l = link!.data(),
      at = job.changedAtMs,
      now = Date.now();
    if (
      prior!.exists ||
      at < c.collectionStartedAtMs ||
      at > now ||
      proof!.data()?.coordinationOwner !== ATOMIC_COORDINATION_OWNER ||
      proof!.data()?.kind !== "CERTIFICATE" ||
      metadataHash(proof!.data()?.data) !== metadataHash(cert.data) ||
      !l ||
      l.revoked ||
      l.accountSubjectKey !== account ||
      at < l.startedAt ||
      at > l.expiresAtMs
    )
      return;
    const browser = await tx.get(db().doc(`growthSubjects/${l.subjectKey}`));
    if (
      !browser.exists ||
      browser.data()!.deletionState ||
      browser.data()!.revokedAtMs
    )
      return;
    tx.create(prior!.ref, {
      eventId: prior!.id,
      feature: "dsa",
      kind: job.verdict,
      sourceKind: "server",
      sourceKey: digest({ requestId }),
      sessionId: link!.id,
      subjectKey: l.subjectKey,
      subjectGeneration: l.generation,
      accountSubjectKey: account,
      source: reg!.data()!.source ?? "unknown",
      occurredAt: at,
      receivedAt: now,
      expireAt: expiry(now + 45 * DAY),
    });
    tx.update(reg!.ref, {
      activationAt: Math.min(reg!.data()!.activationAt ?? at, at),
      ...(job.verdict === "ACCEPTED"
        ? { solveAt: Math.min(reg!.data()!.solveAt ?? at, at) }
        : {}),
    });
    tx.set(
      db().doc(`growthLearners/${account}`),
      {
        activityState: "active",
        lastQualifyingAt: Math.max(s.lastQualifyingAt ?? 0, at),
        tracks: FieldValue.arrayUnion("dsa"),
      },
      { merge: true },
    );
    tx.update(subject!.ref, {
      lastQualifyingAt: Math.max(s.lastQualifyingAt ?? 0, at),
    });
  });
}
