import { getFirestore, type Transaction } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { z } from "zod";
import { studioGrant } from "../../packages/domain/src/studio";
import {
  curriculumCommand,
  curriculumInput,
  type CurriculumRecord,
} from "../../packages/domain/src/studio-curriculum";
import {
  studioOptions,
  studioIdentity,
  parse,
  receipt,
  finish,
  checkRevision,
  hash,
} from "./studio-core";
const root = "studioCurricula/ai-builder";
async function access(
  tx: Transaction,
  uid: string,
  role?: "editor" | "reviewer" | "publisher",
) {
  const s = await tx.get(getFirestore().doc(`studioAccess/${uid}`));
  const p = studioGrant.safeParse(s.data());
  if (
    !p.success ||
    !p.data.active ||
    p.data.expiresAtMs <= Date.now() ||
    !p.data.tracks.some((t) => t === "*" || t === "ai-builder") ||
    (role && !p.data.roles.includes(role))
  )
    throw new HttpsError("permission-denied", "Curriculum access required.");
}
export const getStudioCurriculum = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  const c = parse(
    z
      .object({
        beforeRevision: z.number().int().positive().optional(),
        revision: z.number().int().positive().optional(),
      })
      .strict(),
    request.data,
  );
  const db = getFirestore();
  return db.runTransaction(async (tx) => {
    await access(tx, uid);
    const ref = db.doc(root);
    if (c.revision) {
      const version = await tx.get(
        ref.collection("versions").doc(String(c.revision)),
      );
      if (!version.exists)
        throw new HttpsError("not-found", "Version not found.");
      return { publication: version.data() };
    }
    let query = ref.collection("versions").orderBy("revision", "desc");
    if (c.beforeRevision) query = query.startAfter(c.beforeRevision);
    const [record, versions] = await Promise.all([
      tx.get(ref),
      tx.get(query.limit(21).select("revision", "publishedAtMs")),
    ]);
    return {
      record: record.exists ? record.data() : null,
      versions: versions.docs.slice(0, 20).map((d) => d.data()),
      cursor: versions.size > 20 ? versions.docs[19]!.data().revision : null,
    };
  });
});
export const changeStudioCurriculum = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  // Bound input before recursively validating the content tree.
  if (Buffer.byteLength(JSON.stringify(request.data) ?? "", "utf8") > 720000)
    throw new HttpsError(
      "invalid-argument",
      "Curriculum request is too large.",
    );
  const c = parse(curriculumCommand, request.data),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    await access(
      tx,
      uid,
      c.action === "publish"
        ? "publisher"
        : ["approve", "return"].includes(c.action)
          ? "reviewer"
          : "editor",
    );
    const ref = db.doc(root),
      snap = await tx.get(ref),
      old = snap.exists ? (snap.data() as CurriculumRecord) : null;
    const r = await receipt(tx, uid, c, "curriculum");
    if (r.result) return r.result;
    checkRevision(old?.revision ?? 0, c.expectedRevision);
    const now = Date.now();
    let next: CurriculumRecord;
    if (c.action === "save" || c.action === "restore") {
      // Editing an in-review snapshot is never allowed; author must receive it back first.
      if (old?.status === "review")
        throw new HttpsError(
          "failed-precondition",
          "Return this review to a draft first.",
        );
      let input = c.input;
      if (c.action === "restore") {
        const v = await tx.get(
          ref.collection("versions").doc(String(c.restoreRevision)),
        );
        if (!v.exists) throw new HttpsError("not-found", "Version not found.");
        input = parse(curriculumInput, v.data()!.input);
      }
      next = {
        input: input!,
        revision: c.expectedRevision + 1,
        status: "draft",
        authorUid: uid,
        changedAtMs: now,
        ...(old?.liveRevision ? { liveRevision: old.liveRevision } : {}),
      };
    } else {
      if (!old)
        throw new HttpsError("not-found", "Save a curriculum draft first.");
      next = { ...old, revision: old.revision + 1, changedAtMs: now };
      if (c.action === "submit") {
        if (old.authorUid !== uid || old.status !== "draft")
          throw new HttpsError(
            "failed-precondition",
            "Submit your saved draft.",
          );
        parse(curriculumInput, old.input);
        next.status = "review";
        delete next.reason;
      } else {
        if (old.authorUid === uid)
          throw new HttpsError(
            "permission-denied",
            "Independent review and publication required.",
          );
        if (c.action === "return") {
          if (old.status !== "review")
            throw new HttpsError(
              "failed-precondition",
              "Review is not current.",
            );
          next.status = "draft";
          next.reason = c.reason!;
          delete next.approvedBy;
          delete next.approvedHash;
        } else if (c.action === "approve") {
          if (old.status !== "review")
            throw new HttpsError(
              "failed-precondition",
              "Review is not current.",
            );
          parse(curriculumInput, old.input);
          next.status = "approved";
          next.approvedBy = uid;
          next.approvedHash = hash(old.input);
        } else {
          if (
            old.status !== "approved" ||
            !old.approvedBy ||
            old.approvedBy === old.authorUid ||
            old.approvedHash !== hash(old.input) ||
            old.liveRevision === old.revision
          )
            throw new HttpsError(
              "failed-precondition",
              "Approve the current draft before publishing.",
            );
          parse(curriculumInput, old.input);
          next.liveRevision = next.revision;
          const publication = {
            input: old.input,
            revision: next.revision,
            publishedAtMs: now,
          };
          tx.create(
            ref.collection("versions").doc(String(next.revision)),
            publication,
          );
          tx.set(db.doc("publicCurricula/ai-builder"), publication);
        }
      }
    }
    tx.set(ref, next);
    return finish(
      tx,
      r,
      { revision: next.revision, status: next.status },
      {
        actorUid: uid,
        module: "curriculum",
        action: c.action,
        resourceId: "ai-builder",
        revision: next.revision,
        track: "ai-builder",
      },
    );
  });
});
