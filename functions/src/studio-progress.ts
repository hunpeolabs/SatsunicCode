import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { z } from "zod";
import type { StudioPublication } from "../../packages/domain/src/studio";
import { studioId } from "../../packages/domain/src/studio-projects";
import { revisionCommand } from "../../packages/domain/src/studio-management";
import {
  studioOptions,
  studioIdentity,
  parse,
  receipt,
  finish,
  checkRevision,
  pageQuery,
  pageResult,
} from "./studio-core";
export const changeOwnPublishedProgress = onCall(
  studioOptions,
  async (request) => {
    const uid = studioIdentity(request),
      c = parse(
        z
          .object({
            ...revisionCommand,
            versionKey: z.string().regex(/^[a-zA-Z0-9-]{1,200}$/),
            nodeStatus: z
              .array(
                z
                  .object({
                    id: studioId,
                    status: z.enum(["not-started", "in-progress", "completed"]),
                  })
                  .strict(),
              )
              .max(60),
          })
          .strict(),
        request.data,
      ),
      db = getFirestore();
    return db.runTransaction(async (tx) => {
      const ref = db.doc(`users/${uid}/studioEnrollments/${c.versionKey}`),
        [old, publication] = await Promise.all([
          tx.get(ref),
          tx.get(db.doc(`publicStudioVersions/${c.versionKey}`)),
        ]);
      const r = await receipt(tx, uid, c, "versioned-progress");
      if (r.result) return r.result;
      checkRevision(Number(old.data()?.revision ?? 0), c.expectedRevision);
      const p = publication.data() as StudioPublication | undefined;
      if (
        !p ||
        p.input.kind !== "roadmap" ||
        new Set(c.nodeStatus.map((n) => n.id)).size !== c.nodeStatus.length ||
        c.nodeStatus.some((n) => !p.input.nodes.some((x) => x.id === n.id))
      )
        throw new HttpsError(
          "invalid-argument",
          "Select a published roadmap and valid steps.",
        );
      const value = {
        versionKey: c.versionKey,
        title: p.input.title,
        track: p.input.track,
        policyVersion: `roadmap-${p.revision}`,
        nodeIds: p.input.nodes.map((n) => n.id),
        nodeStatus: c.nodeStatus,
        source: "self-reported",
        revision: c.expectedRevision + 1,
        changedAtMs: Date.now(),
      };
      tx.set(ref, value);
      return finish(
        tx,
        r,
        { revision: value.revision, versionKey: c.versionKey },
        {
          actorUid: uid,
          module: "progress",
          action: old.exists ? "update" : "enroll",
          resourceId: p.id,
          revision: value.revision,
          track: p.input.track,
        },
      );
    });
  },
);
export const getOwnVersionedProgress = onCall(
  studioOptions,
  async (request) => {
    const uid = studioIdentity(request),
      c = parse(
        z
          .object({
            versionKey: z
              .string()
              .regex(/^[a-zA-Z0-9-]{1,200}$/)
              .optional(),
            evidenceCursor: z
              .string()
              .regex(/^[a-zA-Z0-9-]{1,200}$/)
              .optional(),
            cursor: z
              .string()
              .regex(/^[a-zA-Z0-9-]{1,200}$/)
              .optional(),
          })
          .strict(),
        request.data,
      ),
      db = getFirestore();
    const [enrollments, evidence] = await Promise.all([
      pageQuery(
        c.versionKey
          ? db
              .collection(`users/${uid}/studioEnrollments`)
              .where("versionKey", "==", c.versionKey)
          : db.collection(`users/${uid}/studioEnrollments`),
        c.cursor,
      ).get(),
      pageQuery(
        db
          .collection(`users/${uid}/projectEvidenceCurrent`)
          .where("status", "==", "current"),
        c.evidenceCursor,
      ).get(),
    ]);
    return {
      enrollments: pageResult(enrollments.docs, (d) => d),
      evidence: evidence.docs.slice(0, 20).map((d) => d.data()),
      evidenceCursor: evidence.size > 20 ? evidence.docs[19]!.id : null,
      evidenceComplete: evidence.size <= 20,
    };
  },
);
