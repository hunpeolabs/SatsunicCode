import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/https";
import { z } from "zod";
import {
  siteConfig,
  type SiteConfigRecord,
} from "../../packages/domain/src/studio-site";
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
  readManagement,
} from "./studio-core";
const sitePermission = async (
  tx: Parameters<typeof requireManagement>[0],
  uid: string,
) => {
  const g = await readManagement(tx, uid),
    p = g?.permissions.find((p) =>
      ["site-edit", "site-review", "site-publish"].includes(p),
    );
  if (!p) throw new HttpsError("permission-denied", "Site access required.");
  const grant = await requireManagement(tx, uid, p);
  if (!grant.tracks.includes("*"))
    throw new HttpsError("permission-denied", "Site-wide access required.");
  return grant;
};
export const getStudioSiteConfig = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({ beforeRevision: z.number().int().positive().optional() })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    await sitePermission(tx, uid);
    const [s, versions] = await Promise.all([
      tx.get(db.doc("studioSiteConfig/current")),
      tx.get(
        (c.beforeRevision
          ? db
              .collection("studioSiteConfig/current/versions")
              .where("revision", "<", c.beforeRevision)
          : db.collection("studioSiteConfig/current/versions")
        )
          .orderBy("revision", "desc")
          .limit(21),
      ),
    ]);
    return {
      record: s.exists ? s.data() : null,
      versionsCursor:
        versions.size > 20 ? versions.docs[19]!.data().revision : null,
      versions: versions.docs.slice(0, 20).map((d) => ({
        revision: d.data().revision,
        changedAtMs: d.data().changedAtMs,
      })),
    };
  });
});
export const changeStudioSiteConfig = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          ...revisionCommand,
          action: z.enum([
            "save",
            "submit",
            "approve",
            "return",
            "publish",
            "restore",
          ]),
          input: siteConfig.optional(),
          reason: z.string().max(1000).optional(),
          restoreRevision: z.number().int().positive().optional(),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const grant = await requireManagement(
      tx,
      uid,
      ["approve", "return"].includes(c.action)
        ? "site-review"
        : c.action === "publish"
          ? "site-publish"
          : "site-edit",
    );
    if (!grant.tracks.includes("*"))
      throw new HttpsError("permission-denied", "Site-wide access required.");
    const ref = db.doc("studioSiteConfig/current"),
      s = await tx.get(ref),
      old = s.exists ? (s.data() as SiteConfigRecord) : null,
      r = await receipt(tx, uid, c, "site");
    if (r.result) return r.result;
    checkRevision(old?.revision ?? 0, c.expectedRevision);
    let next: SiteConfigRecord;
    if (c.action === "save") {
      if (!c.input)
        throw new HttpsError("permission-denied", "Only the author can edit.");
      next = {
        input: c.input,
        revision: c.expectedRevision + 1,
        authorUid: uid,
        changedAtMs: Date.now(),
        status: "draft",
        ...(old?.liveRevision ? { liveRevision: old.liveRevision } : {}),
      };
    } else {
      if (!old) throw new HttpsError("not-found", "Configuration not found.");
      next = { ...old, revision: old.revision + 1, changedAtMs: Date.now() };
      if (c.action === "restore") {
        if (uid !== old.authorUid || !c.restoreRevision)
          throw new HttpsError(
            "permission-denied",
            "Author and version required.",
          );
        const v = await tx.get(
          ref.collection("versions").doc(String(c.restoreRevision)),
        );
        if (!v.exists) throw new HttpsError("not-found", "Version not found.");
        next.input = (v.data() as SiteConfigRecord).input;
        next.status = "draft";
        delete next.approvedBy;
        delete next.approvedHash;
      }
      if (c.action === "submit") {
        if (uid !== old.authorUid || old.status !== "draft")
          throw new HttpsError(
            "failed-precondition",
            "Submit an authored draft.",
          );
        next.status = "review";
        delete next.reason;
      }
      if (["approve", "return", "publish"].includes(c.action)) {
        if (uid === old.authorUid)
          throw new HttpsError(
            "permission-denied",
            "Independent review required.",
          );
        if (c.action === "return") {
          if (old.status !== "review" || !c.reason?.trim())
            throw new HttpsError("failed-precondition", "Add a reason.");
          next.status = "draft";
          next.reason = c.reason;
          delete next.approvedBy;
          delete next.approvedHash;
        } else {
          if (
            (c.action === "approve" && old.status !== "review") ||
            (c.action === "publish" &&
              (old.status !== "approved" ||
                old.approvedHash !== hash(old.input) ||
                old.liveRevision === old.revision))
          )
            throw new HttpsError(
              "failed-precondition",
              "Review is not current.",
            );
          if (!old.input.navigation.length || !old.input.tracks.length)
            throw new HttpsError(
              "failed-precondition",
              "Add navigation and tracks.",
            );
          for (const track of old.input.tracks)
            if (track.path !== "/roadmaps/dsa" && !track.versionKey)
              throw new HttpsError(
                "failed-precondition",
                "A track needs a published reader.",
              );
          const keys = [
            ...new Set([
              ...old.input.featured.map((f) => f.versionKey),
              ...old.input.tracks.flatMap((t) =>
                t.versionKey ? [t.versionKey] : [],
              ),
            ]),
          ];
          const versions = await Promise.all(
            keys.map((k) => tx.get(db.doc(`publicStudioVersions/${k}`))),
          );
          if (versions.some((v) => !v.exists))
            throw new HttpsError(
              "failed-precondition",
              "A publication is missing.",
            );
          for (const t of old.input.tracks) {
            if (!t.versionKey) continue;
            const p = versions.find((v) => v.id === t.versionKey)!.data()!;
            const expected =
              p.input.kind === "roadmap"
                ? `/roadmaps/${p.input.slug}`
                : p.input.kind === "challenge"
                  ? `/practice/${p.input.slug}`
                  : ["project", "lab"].includes(p.input.kind)
                    ? `/projects/${p.input.slug}`
                    : "";
            if (t.path !== expected || t.id !== p.input.track)
              throw new HttpsError(
                "failed-precondition",
                "Track destination does not match its publication.",
              );
          }
          if (c.action === "approve") {
            next.status = "approved";
            next.approvedBy = uid;
            next.approvedHash = hash(old.input);
          } else next.liveRevision = next.revision;
        }
      }
    }
    tx.set(ref, next);
    if (c.action === "publish") {
      tx.create(ref.collection("versions").doc(String(next.revision)), next);
      tx.set(db.doc("publicSiteConfig/current"), {
        input: next.input,
        revision: next.revision,
        publishedAtMs: Date.now(),
      });
    }
    return finish(
      tx,
      r,
      { revision: next.revision, status: next.status },
      {
        actorUid: uid,
        module: "site",
        action: c.action,
        resourceId: "current",
        revision: next.revision,
      },
    );
  });
});
