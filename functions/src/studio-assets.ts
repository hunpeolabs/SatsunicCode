import { getFirestore, type Transaction } from "firebase-admin/firestore";
import { getStorage } from "firebase-admin/storage";
import { HttpsError, onCall } from "firebase-functions/https";
import { z } from "zod";
import {
  assetInput,
  type StudioAsset,
} from "../../packages/domain/src/studio-management";
import {
  studioId,
  type ProjectAttempt,
} from "../../packages/domain/src/studio-projects";
import {
  studioOptions,
  studioIdentity,
  parse,
  requireManagement,
  bytesHash,
  hash,
  pageQuery,
  pageResult,
} from "./studio-core";
const bucket = () =>
  getStorage().bucket(
    process.env.FUNCTIONS_EMULATOR === "true"
      ? "demo-satsuniccode.appspot.com"
      : undefined,
  );
const path = (id: string) => `studioPrivateAssets/${id}`;
export function validAssetBytes(
  bytes: Buffer,
  mime: StudioAsset["mime"],
): boolean {
  if (!bytes.length || bytes.length > 2 * 1024 * 1024) return false;
  if (mime === "image/png")
    return bytes
      .subarray(0, 8)
      .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === "application/pdf")
    return bytes.subarray(0, 5).toString("ascii") === "%PDF-";
  const text = bytes.toString("utf8");
  return (
    Buffer.from(text, "utf8").equals(bytes) &&
    !bytes.includes(0) &&
    !/^\s*(?:<!doctype|<html|<svg)/i.test(text)
  );
}
async function assetAccess(
  tx: Transaction,
  uid: string,
  a: StudioAsset,
  write = false,
  attemptId?: string,
) {
  if (a.scope === "personal") {
    if (a.ownerUid === uid) return;
    if (!write && attemptId) {
      const s = await tx.get(
          getFirestore().doc(`studioProjectAttempts/${attemptId}`),
        ),
        attempt = s.data() as ProjectAttempt | undefined;
      if (
        attempt?.reviewerUid === uid &&
        attempt.ownerUid === a.ownerUid &&
        attempt.artifactHashes.some((x) => x.id === a.id && x.hash === a.hash)
      ) {
        await requireManagement(tx, uid, "project-review", attempt.track);
        return;
      }
    }
    throw new HttpsError("permission-denied", "Artifact access required.");
  }
  await requireManagement(
    tx,
    uid,
    "assets",
    a.scope === "track" ? a.scopeId : undefined,
    a.scope === "org" ? a.scopeId : undefined,
  );
  if (write && a.ownerUid !== uid)
    throw new HttpsError("permission-denied", "Asset owner required.");
}
export async function verifyAssetBytes(
  uid: string,
  id: string,
  attemptId?: string,
): Promise<StudioAsset> {
  const db = getFirestore();
  const a = await db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioAssets/${id}`));
    if (!s.exists) throw new HttpsError("not-found", "Artifact not found.");
    const value = s.data() as StudioAsset;
    await assetAccess(tx, uid, value, false, attemptId);
    return value;
  });
  const [bytes] = await bucket().file(path(id)).download();
  if (
    a.status !== "ready" ||
    bytesHash(bytes) !== a.hash ||
    bytes.length !== a.size ||
    !validAssetBytes(bytes, a.mime)
  )
    throw new HttpsError("failed-precondition", "Artifact is not ready.");
  return a;
}
export const uploadStudioAsset = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      assetInput.extend({ requestId: z.string().uuid() }),
      request.data,
    ),
    db = getFirestore();
  const bytes = Buffer.from(c.base64, "base64");
  if (bytes.toString("base64") !== c.base64 || !validAssetBytes(bytes, c.mime))
    throw new HttpsError("invalid-argument", "Check file type and size.");
  const fingerprint = hash(c),
    a: StudioAsset = {
      id: c.id,
      ownerUid: uid,
      scope: c.scope,
      scopeId: c.scopeId,
      name: c.name,
      mime: c.mime,
      rights: c.rights,
      size: bytes.length,
      hash: bytesHash(bytes),
      status: "staging",
      atMs: Date.now(),
    };
  const initial = await db.runTransaction(async (tx) => {
    await assetAccess(tx, uid, a, true);
    const ref = db.doc(`studioAssets/${c.id}`),
      old = await tx.get(ref),
      receipt = await tx.get(
        db.doc(`studioAssetRequests/${uid}-${c.requestId}`),
      );
    if (receipt.exists && receipt.data()?.fingerprint !== fingerprint)
      throw new HttpsError("already-exists", "Request changed.");
    if (
      old.exists &&
      (old.data()?.ownerUid !== uid ||
        old.data()?.hash !== a.hash ||
        old.data()?.requestId !== c.requestId)
    )
      throw new HttpsError("already-exists", "Choose a new file ID.");
    if (!old.exists) {
      const rateRef = db.doc(`studioAssetRate/${uid}`),
        rate = await tx.get(rateRef),
        hour = Math.floor(Date.now() / 3600000),
        count =
          rate.data()?.hour === hour ? Number(rate.data()?.count ?? 0) : 0,
        usedBytes =
          rate.data()?.hour === hour ? Number(rate.data()?.bytes ?? 0) : 0;
      if (count >= 10 || usedBytes + bytes.length > 20 * 1024 * 1024)
        throw new HttpsError(
          "resource-exhausted",
          "Upload limit reached. Try later.",
        );
      tx.set(rateRef, {
        hour,
        count: count + 1,
        bytes: usedBytes + bytes.length,
      });
      tx.create(ref, { ...a, requestId: c.requestId });
      tx.create(db.doc(`studioAssetRequests/${uid}-${c.requestId}`), {
        fingerprint,
        assetId: c.id,
      });
    }
    return old.exists ? (old.data() as StudioAsset) : a;
  });
  if (initial.status !== "ready") {
    const file = bucket().file(path(c.id));
    await file.save(bytes, {
      resumable: false,
      contentType: c.mime,
      metadata: { metadata: { hash: a.hash } },
    });
    const [readback] = await file.download();
    if (bytesHash(readback) !== a.hash)
      throw new HttpsError("unavailable", "File verification pending.");
  }
  return db.runTransaction(async (tx) => {
    const ref = db.doc(`studioAssets/${c.id}`),
      s = await tx.get(ref),
      stored = s.data() as StudioAsset;
    await assetAccess(tx, uid, stored, true);
    if (stored.hash !== a.hash)
      throw new HttpsError("aborted", "File changed.");
    if (stored.status !== "ready") {
      tx.update(ref, { status: "ready", verifiedAtMs: Date.now() });
      tx.create(db.doc(`studioManagementAudit/asset-${uid}-${c.requestId}`), {
        module: "assets",
        action: "upload",
        actorUid: uid,
        resourceId: c.id,
        revision: 1,
        track: c.scope === "track" ? c.scopeId : "private",
        atMs: Date.now(),
      });
    }
    return { ...stored, status: "ready" as const };
  });
});
export const getScopedAsset = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z.object({ id: studioId, attemptId: studioId.optional() }).strict(),
      request.data,
    ),
    db = getFirestore();
  const a = await db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioAssets/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "File not found.");
    const a = s.data() as StudioAsset;
    await assetAccess(tx, uid, a, false, c.attemptId);
    if (a.status !== "ready")
      throw new HttpsError("failed-precondition", "File verification pending.");
    return a;
  });
  const [bytes] = await bucket().file(path(a.id)).download();
  if (bytesHash(bytes) !== a.hash)
    throw new HttpsError("failed-precondition", "File verification failed.");
  // Recheck after I/O so revoke/reassignment does not expose bytes under stale authorization.
  await db.runTransaction((tx) => assetAccess(tx, uid, a, false, c.attemptId));
  return { asset: a, base64: bytes.toString("base64") };
});
export const listStudioAssets = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          scope: z.enum(["personal", "track", "org"]),
          scopeId: studioId,
          cursor: studioId.optional(),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    if (c.scope !== "personal")
      await requireManagement(
        tx,
        uid,
        "assets",
        c.scope === "track" ? c.scopeId : undefined,
        c.scope === "org" ? c.scopeId : undefined,
      );
    const q =
      c.scope === "personal"
        ? db
            .collection("studioAssets")
            .where("ownerUid", "==", uid)
            .where("scope", "==", "personal")
        : db
            .collection("studioAssets")
            .where("scope", "==", c.scope)
            .where("scopeId", "==", c.scopeId);
    const rows = await tx.get(pageQuery(q, c.cursor));
    return pageResult(rows.docs, (d) => d as StudioAsset);
  });
});
