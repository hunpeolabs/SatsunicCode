import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/https";
import { z } from "zod";
import type { StudioPublication } from "../../packages/domain/src/studio";
import {
  studioId,
  projectSubmission,
  projectReview,
  attainedOutcomes,
  type ProjectWork,
  type ProjectAttempt,
  type ProjectReviewRecord,
  type ProjectEvidence,
} from "../../packages/domain/src/studio-projects";
import {
  revisionCommand,
  type StudioAsset,
} from "../../packages/domain/src/studio-management";
import {
  studioOptions,
  studioIdentity,
  parse,
  requireManagement,
  receipt,
  finish,
  checkRevision,
  pageQuery,
  pageResult,
  scopeQuery,
  timeCursor,
  timePageQuery,
  timePageResult,
} from "./studio-core";
import { verifyAssetBytes } from "./studio-assets";
const versionKey = z.string().regex(/^[a-zA-Z0-9-]{1,200}$/);
const workCommand = z
  .object({
    ...revisionCommand,
    id: studioId,
    action: z.enum(["begin", "save", "submit"]),
    versionKey: versionKey.optional(),
    milestoneIds: z.array(studioId).max(30).optional(),
    submission: projectSubmission.optional(),
  })
  .strict();
export const changeOwnProjectWork = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(workCommand, request.data),
    db = getFirestore();
  // Artifact verification performs Storage I/O before the transaction; canonical readiness/hash is rechecked inside.
  if (c.action === "submit" && c.submission)
    for (const id of c.submission.assetIds) await verifyAssetBytes(uid, id);
  return db.runTransaction(async (tx) => {
    const ref = db.doc(`users/${uid}/projectWork/${c.id}`),
      snap = await tx.get(ref),
      previous = snap.exists ? (snap.data() as ProjectWork) : null;
    const r = await receipt(tx, uid, c, "project-work");
    if (r.result) return r.result;
    checkRevision(previous?.revision ?? 0, c.expectedRevision);
    const key = previous?.versionKey ?? c.versionKey;
    if (!key)
      throw new HttpsError("invalid-argument", "Select a published project.");
    const publication = await tx.get(db.doc(`publicStudioVersions/${key}`)),
      p = publication.data() as StudioPublication | undefined;
    if (!p?.input.project || !["project", "lab"].includes(p.input.kind))
      throw new HttpsError("not-found", "Project not found.");
    if (c.action === "begin" && previous)
      throw new HttpsError("already-exists", "Project already started.");
    if (c.action !== "begin" && !previous)
      throw new HttpsError("failed-precondition", "Start the project first.");
    const milestoneIds = c.milestoneIds ?? previous?.milestoneIds ?? [];
    if (
      new Set(milestoneIds).size !== milestoneIds.length ||
      milestoneIds.some(
        (id) => !p.input.project!.milestones.some((m) => m.id === id),
      )
    )
      throw new HttpsError("invalid-argument", "Unknown milestone.");
    const work: ProjectWork = {
      id: c.id,
      ownerUid: uid,
      versionKey: key,
      title: p.input.title,
      track: p.input.track,
      revision: c.expectedRevision + 1,
      milestoneIds,
      changedAtMs: Date.now(),
    };
    let attempt: ProjectAttempt | undefined;
    if (c.action === "submit") {
      if (
        !c.submission ||
        c.submission.milestones.some(
          (m) => !p.input.project!.milestones.some((x) => x.id === m.id),
        ) ||
        new Set(c.submission.milestones.map((m) => m.id)).size !==
          c.submission.milestones.length
      )
        throw new HttpsError("invalid-argument", "Add milestone evidence.");
      const assets = await Promise.all(
        c.submission.assetIds.map((id) => tx.get(db.doc(`studioAssets/${id}`))),
      );
      if (
        new Set(c.submission.assetIds).size !== assets.length ||
        assets.some(
          (s) =>
            !s.exists ||
            s.data()?.ownerUid !== uid ||
            s.data()?.scope !== "personal" ||
            s.data()?.status !== "ready",
        )
      )
        throw new HttpsError("failed-precondition", "Artifacts are not ready.");
      if (
        p.input.project.outcomes.some((o) => o.requiresArtifact) &&
        !assets.length
      )
        throw new HttpsError(
          "failed-precondition",
          "Add the required artifact.",
        );
      attempt = {
        id: c.requestId,
        workId: c.id,
        ownerUid: uid,
        versionKey: key,
        title: p.input.title,
        track: p.input.track,
        submission: c.submission,
        artifactHashes: assets.map((s) => ({
          id: s.id,
          hash: (s.data() as StudioAsset).hash,
        })),
        revision: 1,
        status: "submitted",
        atMs: Date.now(),
      };
    }
    tx.set(ref, work);
    if (attempt)
      tx.create(db.doc(`studioProjectAttempts/${attempt.id}`), attempt);
    return finish(
      tx,
      r,
      {
        id: c.id,
        revision: work.revision,
        ...(attempt ? { attemptId: attempt.id } : {}),
      },
      {
        actorUid: uid,
        module: "project-work",
        action: c.action,
        resourceId: c.id,
        revision: work.revision,
        track: work.track,
      },
    );
  });
});
const list = z.object({ cursor: studioId.optional() }).strict();
export const listOwnProjectWork = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(list, request.data);
  const rows = await pageQuery(
    getFirestore().collection(`users/${uid}/projectWork`),
    c.cursor,
  ).get();
  return pageResult(rows.docs, (d) => d as ProjectWork);
});
export const getOwnProjectWork = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z.object({ id: studioId, cursor: studioId.optional() }).strict(),
      request.data,
    ),
    db = getFirestore();
  const [work, attempts, evidence] = await Promise.all([
    db.doc(`users/${uid}/projectWork/${c.id}`).get(),
    pageQuery(
      db
        .collection("studioProjectAttempts")
        .where("ownerUid", "==", uid)
        .where("workId", "==", c.id),
      c.cursor,
    ).get(),
    db
      .collection(`users/${uid}/projectEvidenceCurrent`)
      .where("workId", "==", c.id)
      .limit(31)
      .get(),
  ]);
  if (!work.exists) throw new HttpsError("not-found", "Project not found.");
  const reviews = await Promise.all(
    attempts.docs
      .slice(0, 20)
      .map((d) =>
        d.data().latestReviewId
          ? db
              .doc(
                `studioProjectAttempts/${d.id}/reviews/${d.data().latestReviewId}`,
              )
              .get()
          : null,
      ),
  );
  return {
    work: work.data(),
    ...pageResult(attempts.docs, (d, id) => ({
      ...(d as ProjectAttempt),
      review:
        reviews.find((r) => r?.ref.parent.parent?.id === id)?.data() ?? null,
    })),
    evidence: evidence.docs
      .map((d) => d.data())
      .filter((d) => d.status === "current"),
  };
});
export const listProjectAttempts = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          cursor: studioId.optional(),
          assignedOnly: z.boolean().default(false),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const g = await requireManagement(
      tx,
      uid,
      c.assignedOnly ? "project-review" : "project-dispatch",
    );
    let q = scopeQuery(db.collection("studioProjectAttempts"), g);
    if (c.assignedOnly) q = q.where("reviewerUid", "==", uid);
    const rows = await tx.get(pageQuery(q, c.cursor));
    return pageResult(rows.docs, (d, id) => {
      const a = d as ProjectAttempt;
      return {
        id,
        title: a.title,
        track: a.track,
        status: a.status,
        revision: a.revision,
        atMs: a.atMs,
      };
    });
  });
});
export const assignProjectReviewer = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({ ...revisionCommand, id: studioId, reviewerUid: studioId })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(db.doc(`studioProjectAttempts/${c.id}`));
    if (!snap.exists) throw new HttpsError("not-found", "Attempt not found.");
    const a = snap.data() as ProjectAttempt;
    await requireManagement(tx, uid, "project-dispatch", a.track);
    await requireManagement(tx, c.reviewerUid, "project-review", a.track);
    if (c.reviewerUid === a.ownerUid || uid === a.ownerUid)
      throw new HttpsError("permission-denied", "Independent review required.");
    const r = await receipt(tx, uid, c, "project-assign");
    if (r.result) return r.result;
    checkRevision(a.revision, c.expectedRevision);
    if (a.status === "reviewed")
      throw new HttpsError(
        "failed-precondition",
        "This attempt has already been reviewed.",
      );
    tx.update(snap.ref, {
      reviewerUid: c.reviewerUid,
      revision: a.revision + 1,
      status: "assigned",
    });
    return finish(
      tx,
      r,
      { id: c.id, revision: a.revision + 1 },
      {
        actorUid: uid,
        module: "project-review",
        action: "assign",
        resourceId: c.id,
        revision: a.revision + 1,
        track: a.track,
      },
    );
  });
});
export const getProjectAttempt = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z.object({ id: studioId, cursor: timeCursor.optional() }).strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioProjectAttempts/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Attempt not found.");
    const a = s.data() as ProjectAttempt;
    await requireManagement(tx, uid, "project-review", a.track);
    if (a.reviewerUid !== uid || a.ownerUid === uid)
      throw new HttpsError("permission-denied", "Assigned reviewer required.");
    const [pub, reviews] = await Promise.all([
      tx.get(db.doc(`publicStudioVersions/${a.versionKey}`)),
      tx.get(timePageQuery(s.ref.collection("reviews"), c.cursor)),
    ]);
    return {
      attempt: a,
      publication: pub.data(),
      reviews: timePageResult(reviews.docs, (d) => d).items,
      reviewsCursor: timePageResult(reviews.docs, (d) => d).cursor,
    };
  });
});
export const reviewProjectAttempt = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({ ...revisionCommand, id: studioId, review: projectReview })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  const artifacts = await db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioProjectAttempts/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Attempt not found.");
    const a = s.data() as ProjectAttempt;
    await requireManagement(tx, uid, "project-review", a.track);
    if (a.reviewerUid !== uid)
      throw new HttpsError("permission-denied", "Assigned reviewer required.");
    return a.artifactHashes;
  });
  for (const artifact of artifacts)
    await verifyAssetBytes(uid, artifact.id, c.id);
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioProjectAttempts/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Attempt not found.");
    const a = s.data() as ProjectAttempt;
    await requireManagement(tx, uid, "project-review", a.track);
    if (a.reviewerUid !== uid || a.ownerUid === uid)
      throw new HttpsError("permission-denied", "Assigned reviewer required.");
    const r = await receipt(tx, uid, c, "project-review");
    if (r.result) return r.result;
    checkRevision(a.revision, c.expectedRevision);
    if ((a.latestReviewId ?? undefined) !== c.review.supersedesReviewId)
      throw new HttpsError("aborted", "Load the current review.");
    const [pub, previousEvidence, assets] = await Promise.all([
      tx.get(db.doc(`publicStudioVersions/${a.versionKey}`)),
      tx.get(
        db
          .collection(`users/${a.ownerUid}/projectEvidenceCurrent`)
          .where("attemptId", "==", a.id)
          .limit(31),
      ),
      Promise.all(
        a.artifactHashes.map((x) => tx.get(db.doc(`studioAssets/${x.id}`))),
      ),
    ]);
    const p = pub.data() as StudioPublication | undefined,
      definition = p?.input.project;
    if (
      !definition ||
      c.review.results.length !== definition.criteria.length ||
      new Set(c.review.results.map((x) => x.id)).size !==
        definition.criteria.length ||
      c.review.results.some(
        (x) => !definition.criteria.some((y) => y.id === x.id),
      )
    )
      throw new HttpsError("invalid-argument", "Review every criterion.");
    const artifactsReady =
      assets.length > 0 &&
      assets.every(
        (s, i) =>
          s.data()?.ownerUid === a.ownerUid &&
          s.data()?.status === "ready" &&
          s.data()?.hash === a.artifactHashes[i]!.hash,
      );
    const outcomes = attainedOutcomes(
      definition,
      c.review.results,
      artifactsReady,
    ).filter((o) =>
      a.submission.milestones.some(
        (m) => m.id === o.milestoneId && m.evidence.trim(),
      ),
    );
    const review: ProjectReviewRecord = {
      id: c.requestId,
      attemptId: a.id,
      reviewerUid: uid,
      results: c.review.results,
      feedback: c.review.feedback,
      atMs: Date.now(),
      ...(a.latestReviewId ? { supersedesReviewId: a.latestReviewId } : {}),
    };
    tx.create(s.ref.collection("reviews").doc(review.id), review);
    for (const old of previousEvidence.docs)
      tx.update(old.ref, {
        status: "revoked",
        supersededByReviewId: review.id,
      });
    for (const outcome of outcomes) {
      const old = previousEvidence.docs.find(
          (d) => d.data().outcome === outcome.id,
        ),
        id = `${review.id}-${outcome.id}`;
      const evidence: ProjectEvidence = {
        id,
        outcome: outcome.id,
        skill: outcome.skill,
        assignmentVersion: a.versionKey,
        rubricVersion: definition.rubricVersion,
        policyVersion: definition.policyVersion,
        attemptId: a.id,
        reviewId: review.id,
        artifactHashes: a.artifactHashes,
        reviewerUid: uid,
        atMs: Date.now(),
        ...(old
          ? { supersedesEvidenceId: old.data().evidenceId as string }
          : {}),
      };
      tx.create(db.doc(`users/${a.ownerUid}/projectEvidence/${id}`), evidence);
      tx.set(
        db.doc(
          `users/${a.ownerUid}/projectEvidenceCurrent/${a.id}-${outcome.id}`,
        ),
        { ...evidence, evidenceId: id, workId: a.workId, status: "current" },
      );
    }
    tx.update(s.ref, {
      status: "reviewed",
      latestReviewId: review.id,
      revision: a.revision + 1,
    });
    return finish(
      tx,
      r,
      {
        id: a.id,
        revision: a.revision + 1,
        attained: outcomes.map((o) => o.id),
      },
      {
        actorUid: uid,
        module: "project-review",
        action: a.latestReviewId ? "correct" : "review",
        resourceId: a.id,
        revision: a.revision + 1,
        track: a.track,
      },
    );
  });
});
