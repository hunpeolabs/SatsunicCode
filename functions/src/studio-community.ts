import { getFirestore, type Transaction } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/https";
import { z } from "zod";
import { runCommunity, actor } from "./community";
import { readOwnedLogo } from "./company-logo";
import {
  studioOptions,
  parse,
  requireManagement,
  pageQuery,
  pageResult,
} from "./studio-core";
const kindSchema = z.enum(["company", "review", "salary", "report"]),
  id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/),
  collectionFor = (kind: string) =>
    ({
      company: "companySuggestions",
      review: "reviewSubmissions",
      salary: "salarySubmissions",
      report: "communityReports",
    })[kind]!;
async function access(tx: Transaction, uid: string, kind: string) {
  const g = await requireManagement(
    tx,
    uid,
    kind === "salary" ? "salary" : "community",
  );
  if (!g.tracks.includes("*"))
    throw new HttpsError(
      "permission-denied",
      "Community-wide access required.",
    );
}
export const listStudioCommunity = onCall(studioOptions, async (request) => {
  const uid = actor(request),
    c = parse(
      z
        .object({
          kind: kindSchema,
          status: z.enum([
            "PENDING_MODERATION",
            "APPEALED",
            "PUBLISHED",
            "CHANGES_REQUESTED",
            "REJECTED",
            "REMOVED",
          ]),
          cursor: id.optional(),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    await access(tx, uid, c.kind);
    const rows = await tx.get(
      pageQuery(
        db.collection(collectionFor(c.kind)).where("status", "==", c.status),
        c.cursor,
      ),
    );
    return pageResult(rows.docs, (d, id) => {
      const r = d as {
        revision: number;
        status: string;
        input: { name?: string; headline?: string; role?: string };
        companyName?: string;
      };
      return {
        id,
        kind: c.kind,
        revision: r.revision,
        status: r.status,
        title: r.input.name ?? r.input.headline ?? r.companyName ?? null,
      };
    });
  });
});
export const getStudioCommunityCase = onCall(studioOptions, async (request) => {
  const uid = actor(request),
    c = parse(z.object({ kind: kindSchema, id }).strict(), request.data),
    db = getFirestore();
  const value = await db.runTransaction(async (tx) => {
    await access(tx, uid, c.kind);
    const s = await tx.get(db.doc(`${collectionFor(c.kind)}/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Item not found.");
    const r = s.data()!,
      audit = await tx.get(
        db.collection("communityAudit").where("itemId", "==", c.id).limit(20),
      );
    const related =
      c.kind === "salary" && r.cohort
        ? await tx.get(db.doc(`salaryAggregates/${r.cohort}`))
        : c.kind === "report"
          ? await tx.get(db.doc(`publicReviews/${r.input.reviewId}`))
          : null;
    const company = r.input.companyId
      ? await tx.get(db.doc(`companies/${r.input.companyId}`))
      : null;
    return {
      item: {
        id: c.id,
        kind: c.kind,
        revision: r.revision,
        status: r.status,
        input: r.input,
        reason: r.reason ?? null,
        companyName: company?.data()?.name ?? r.companyName ?? null,
      },
      history: audit.docs.map((d) => ({
        action: d.data().action,
        decision: d.data().decision ?? null,
        reason: d.data().reason ?? null,
        atMs: d.data().createdDate?.toMillis?.() ?? null,
      })),
      impact:
        c.kind === "salary"
          ? {
              snapshotAvailable: !!related?.exists,
              snapshotDate: related?.data()?.week ?? null,
            }
          : c.kind === "report"
            ? { reportedReview: related?.exists ? related.data() : null }
            : null,
      logoOwner:
        c.kind === "company" && r.input.logoUploadId
          ? {
              uid: r.ownerUid as string,
              uploadId: r.input.logoUploadId as string,
            }
          : null,
    };
  });
  let logoBase64: string | null = null;
  if (value.logoOwner) {
    logoBase64 = (
      await readOwnedLogo(value.logoOwner.uid, value.logoOwner.uploadId)
    ).toString("base64");
    await db.runTransaction((tx) => access(tx, uid, c.kind));
  }
  return {
    item: value.item,
    history: value.history,
    impact: value.impact,
    logoBase64,
  };
});
export const changeStudioCommunity = onCall(studioOptions, runCommunity);
