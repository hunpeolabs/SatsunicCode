import { getFirestore, type Query } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/https";
import { z } from "zod";
import { studioId } from "../../packages/domain/src/studio-projects";
import {
  interviewMaterial,
  interviewReady,
  type InterviewRecord,
} from "../../packages/domain/src/studio-interviews";
import { revisionCommand } from "../../packages/domain/src/studio-management";
import {
  studioOptions,
  studioIdentity,
  parse,
  requireManagement,
  receipt,
  finish,
  checkRevision,
  hash,
  pageQuery,
  pageResult,
  readManagement,
} from "./studio-core";
async function readAccess(
  tx: Parameters<typeof requireManagement>[0],
  uid: string,
  org: string,
) {
  const g = await readManagement(tx, uid);
  const permission = g?.permissions.find((p) =>
    ["interview-edit", "interview-review", "interview-release"].includes(p),
  );
  if (!permission)
    throw new HttpsError("permission-denied", "Interview access required.");
  return requireManagement(tx, uid, permission, undefined, org);
}
const listSchema = z
  .object({
    orgId: studioId,
    cursor: studioId.optional(),
    releasedOnly: z.boolean().default(false),
    kind: z.enum(["question", "template"]).optional(),
  })
  .strict();
export const listInterviewMaterials = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(listSchema, request.data),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    await readAccess(tx, uid, c.orgId);
    let q: Query = db.collection(`organizations/${c.orgId}/interviewMaterials`);
    if (c.releasedOnly) q = q.where("released", "==", true);
    if (c.kind) q = q.where("kind", "==", c.kind);
    const rows = await tx.get(pageQuery(q, c.cursor));
    const live = c.releasedOnly
      ? await Promise.all(
          rows.docs
            .slice(0, 20)
            .map((d) =>
              tx.get(
                d.ref.collection("versions").doc(String(d.data().liveRevision)),
              ),
            ),
        )
      : [];
    return pageResult(rows.docs, (d, id) => {
      const r = (
        c.releasedOnly
          ? live.find((v) => v.ref.parent.parent?.id === id)?.data()
          : d
      ) as InterviewRecord;
      return {
        id,
        title: r.input.title,
        kind: r.input.kind,
        revision: r.revision,
        status: r.status,
        liveRevision: r.liveRevision ?? null,
        changedAtMs: r.changedAtMs,
      };
    });
  });
});
export const getInterviewMaterial = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          orgId: studioId,
          id: studioId,
          revision: z.number().int().positive().optional(),
          releasedOnly: z.boolean().default(false),
          beforeRevision: z.number().int().positive().optional(),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    await readAccess(tx, uid, c.orgId);
    const ref = db.doc(`organizations/${c.orgId}/interviewMaterials/${c.id}`);
    const current = await tx.get(ref);
    const targetRevision =
      c.revision ??
      (c.releasedOnly ? Number(current.data()?.liveRevision ?? 0) : undefined);
    const s = targetRevision
      ? await tx.get(ref.collection("versions").doc(String(targetRevision)))
      : c.releasedOnly
        ? null
        : current;
    if (!s) throw new HttpsError("not-found", "Released material not found.");
    if (!s.exists) throw new HttpsError("not-found", "Material not found.");
    const versions = await tx.get(
      (c.beforeRevision
        ? ref.collection("versions").where("revision", "<", c.beforeRevision)
        : ref.collection("versions")
      )
        .orderBy("revision", "desc")
        .limit(21),
    );
    const record = s.data() as InterviewRecord;
    const keys = [
      ...new Set(record.input.rounds.flatMap((r) => r.questionKeys)),
    ];
    const questions = await Promise.all(
      keys.map((key) => {
        const index = key.lastIndexOf("--");
        return tx.get(
          db.doc(
            `organizations/${c.orgId}/interviewMaterials/${key.slice(0, index)}/versions/${key.slice(index + 2)}`,
          ),
        );
      }),
    );
    return {
      record,
      questions: questions
        .filter((q) => q.exists)
        .map((q) => ({
          key: `${q.ref.parent.parent!.id}--${q.id}`,
          input: (q.data() as InterviewRecord).input,
        })),
      versionsCursor:
        versions.size > 20 ? versions.docs[19]!.data().revision : null,
      versions: versions.docs.slice(0, 20).map((d) => ({
        revision: d.data().revision,
        changedAtMs: d.data().changedAtMs,
      })),
    };
  });
});
export const changeInterviewMaterial = onCall(
  studioOptions,
  async (request) => {
    const uid = studioIdentity(request),
      c = parse(
        z
          .object({
            ...revisionCommand,
            orgId: studioId,
            id: studioId,
            action: z.enum([
              "save",
              "submit",
              "approve",
              "return",
              "release",
              "restore",
            ]),
            input: interviewMaterial.optional(),
            reason: z.string().max(1000).optional(),
            restoreRevision: z.number().int().positive().optional(),
          })
          .strict(),
        request.data,
      ),
      db = getFirestore();
    return db.runTransaction(async (tx) => {
      await requireManagement(
        tx,
        uid,
        ["approve", "return"].includes(c.action)
          ? "interview-review"
          : c.action === "release"
            ? "interview-release"
            : "interview-edit",
        undefined,
        c.orgId,
      );
      const ref = db.doc(`organizations/${c.orgId}/interviewMaterials/${c.id}`),
        s = await tx.get(ref),
        old = s.exists ? (s.data() as InterviewRecord) : null,
        r = await receipt(tx, uid, c, "interview");
      if (r.result) return r.result;
      checkRevision(old?.revision ?? 0, c.expectedRevision);
      let next: InterviewRecord;
      if (c.action === "save") {
        if (
          !c.input ||
          (old && (old.authorUid !== uid || old.input.kind !== c.input.kind))
        )
          throw new HttpsError(
            "permission-denied",
            "Only the author can edit.",
          );
        next = {
          id: c.id,
          orgId: c.orgId,
          input: c.input,
          authorUid: uid,
          revision: c.expectedRevision + 1,
          status: "draft",
          changedAtMs: Date.now(),
          ...(old?.liveRevision ? { liveRevision: old.liveRevision } : {}),
        };
      } else {
        if (!old) throw new HttpsError("not-found", "Material not found.");
        next = { ...old, revision: old.revision + 1, changedAtMs: Date.now() };
        if (c.action === "restore") {
          if (old.authorUid !== uid || !c.restoreRevision)
            throw new HttpsError(
              "permission-denied",
              "Author and version required.",
            );
          const version = await tx.get(
            ref.collection("versions").doc(String(c.restoreRevision)),
          );
          if (!version.exists)
            throw new HttpsError("not-found", "Version not found.");
          next.input = (version.data() as InterviewRecord).input;
          next.status = "draft";
          delete next.approvedHash;
          delete next.approvedBy;
        }
        if (c.action === "submit") {
          if (
            old.authorUid !== uid ||
            old.status !== "draft" ||
            !interviewReady(old.input)
          )
            throw new HttpsError(
              "failed-precondition",
              "Complete the draft first.",
            );
          next.status = "review";
          delete next.reason;
        }
        if (["approve", "return", "release"].includes(c.action)) {
          if (old.authorUid === uid)
            throw new HttpsError(
              "permission-denied",
              "Independent review required.",
            );
          if (c.action === "return") {
            if (old.status !== "review" || !c.reason?.trim())
              throw new HttpsError("failed-precondition", "Add a reason.");
            next.status = "draft";
            next.reason = c.reason;
            delete next.approvedHash;
            delete next.approvedBy;
          } else {
            if (
              !interviewReady(old.input) ||
              (c.action === "approve" && old.status !== "review") ||
              (c.action === "release" &&
                (old.status !== "approved" ||
                  old.approvedHash !== hash(old.input) ||
                  old.liveRevision === old.revision))
            )
              throw new HttpsError(
                "failed-precondition",
                "Review is not current.",
              );
            const keys = [
              ...new Set(old.input.rounds.flatMap((x) => x.questionKeys)),
            ];
            if (keys.length > 20)
              throw new HttpsError(
                "invalid-argument",
                "Link up to 20 questions.",
              );
            const questions = await Promise.all(
              keys.map((key) => {
                const match = /^([a-zA-Z0-9-]+)--([0-9]+)$/.exec(key);
                if (!match || match[1] === c.id)
                  throw new HttpsError(
                    "invalid-argument",
                    "Choose a released question.",
                  );
                return tx.get(
                  db.doc(
                    `organizations/${c.orgId}/interviewMaterials/${match[1]}/versions/${match[2]}`,
                  ),
                );
              }),
            );
            if (
              questions.some(
                (q) =>
                  !q.exists ||
                  (q.data() as InterviewRecord).input.kind !== "question",
              )
            )
              throw new HttpsError(
                "failed-precondition",
                "A question version is unavailable.",
              );
            if (c.action === "approve") {
              next.status = "approved";
              next.approvedBy = uid;
              next.approvedHash = hash(old.input);
            } else next.liveRevision = next.revision;
          }
        }
      }
      tx.set(ref, {
        ...next,
        kind: next.input.kind,
        released: !!next.liveRevision,
      });
      if (c.action === "release")
        tx.create(ref.collection("versions").doc(String(next.revision)), next);
      return finish(
        tx,
        r,
        { id: c.id, revision: next.revision, status: next.status },
        {
          actorUid: uid,
          module: "interviews",
          action: c.action,
          resourceId: c.id,
          revision: next.revision,
          orgId: c.orgId,
        },
      );
    });
  },
);
