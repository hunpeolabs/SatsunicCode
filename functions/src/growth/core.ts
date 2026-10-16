import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import {
  getFirestore,
  Timestamp,
  type Transaction,
  type DocumentReference,
} from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { defineSecret } from "firebase-functions/params";
import { HttpsError, type CallableRequest } from "firebase-functions/https";
import { z } from "zod";
import { managementGrant } from "../../../packages/domain/src/studio-management";
export const local = process.env.FUNCTIONS_EMULATOR === "true";
export const capabilityKey = defineSecret("FEEDCODE_GROWTH_CAPABILITY_KEY");
// Match the reviewed release budget explicitly, including standalone imports.
// Emulator concurrency is not evidence of production throughput.
const releaseRuntime = {
  serviceAccount: "release-runtime@satsuniccode.iam.gserviceaccount.com",
  minInstances: 0,
  maxInstances: 2,
};
export const options = {
  region: "us-central1",
  enforceAppCheck: !local,
  maxInstances: 2,
  concurrency: local ? 20 : 2,
  timeoutSeconds: 60,
  ...(!local ? { ...releaseRuntime, secrets: [capabilityKey] } : {}),
};
// Auth create/delete remain stable generation 1 (one request per instance).
export const authOptions = {
  timeoutSeconds: 60,
  failurePolicy: true,
  ...(!local ? releaseRuntime : { maxInstances: 2 }),
};
export const db = () => getFirestore();
export const DAY = 86400000;
export const digest = (v: unknown) =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
export const expiry = (ms: number) => Timestamp.fromMillis(ms);
export function parse<T>(schema: z.ZodType<T>, value: unknown) {
  const p = schema.safeParse(value);
  if (!p.success) throw new HttpsError("invalid-argument", "Check the fields.");
  return p.data;
}
export function attested(r: Pick<CallableRequest, "app">) {
  if (!local && !r.app)
    throw new HttpsError("unauthenticated", "App verification required.");
}
export async function actor(r: Pick<CallableRequest, "auth" | "app">) {
  attested(r);
  const uid = r.auth?.uid,
    provider = r.auth?.token.firebase?.sign_in_provider;
  if (!uid || uid.length > 128 || /[\/\u0000-\u001f]/.test(uid))
    throw new HttpsError("unauthenticated", "Sign in first.");
  if (provider === "anonymous" || (!local && provider !== "google.com"))
    throw new HttpsError("permission-denied", "A learner account is required.");
  const user = await getAuth()
    .getUser(uid)
    .catch(() => null);
  if (!user || user.disabled)
    throw new HttpsError("permission-denied", "Account unavailable.");
  if (
    !local &&
    Number(r.auth?.token.auth_time ?? 0) * 1000 <
      Date.parse(user.tokensValidAfterTime ?? "1970-01-01")
  )
    throw new HttpsError("unauthenticated", "Sign in again.");
  return user;
}
export type Module = "growth" | "achievements" | "feedback";
export async function enabled(tx: Transaction, module: Module) {
  const s = await tx.get(db().doc("growthConfig/current"));
  const c = s.data();
  if (
    !c ||
    c.schemaVersion !== 1 ||
    c[`${module}Enabled`] !== true ||
    !Number.isSafeInteger(c.collectionStartedAtMs)
  )
    throw new HttpsError("failed-precondition", "This feature is not enabled.");
  return { startedAt: c.collectionStartedAtMs as number, consentVersion: "v1" };
}
export async function staff(
  tx: Transaction,
  uid: string,
  permission: "growth-read" | "learners-read" | "feedback-manage",
  scope: string,
) {
  if (!local && process.env.STUDIO_ENABLED !== "true")
    throw new HttpsError("unavailable", "Studio is not enabled.");
  const s = await tx.get(db().doc(`studioManagementAccess/${uid}`)),
    p = managementGrant.safeParse(s.data());
  if (
    !p.success ||
    !p.data.active ||
    p.data.expiresAtMs <= Date.now() ||
    !(p.data.permissions as string[]).includes(permission) ||
    !(
      p.data.tracks.includes("*") ||
      (scope !== "global" && p.data.tracks.includes(scope))
    )
  )
    throw new HttpsError("permission-denied", "Access required.");
  return p.data;
}
function secret() {
  const key = local
    ? "demo-only-growth-capability-key-2026"
    : capabilityKey.value();
  if (key.length < 32)
    throw new HttpsError("unavailable", "Feature configuration unavailable.");
  return key;
}
export function token(kind: string, id: string) {
  const key = digest({ kind, id });
  return `${key}.${createHmac("sha256", secret()).update(`${kind}:${key}`).digest("hex")}`;
}
export function tokenKey(kind: string, value: string) {
  const [key, mac] = value.split(".");
  if (
    !key ||
    !mac ||
    !/^[a-f0-9]{64}$/.test(key) ||
    !/^[a-f0-9]{64}$/.test(mac)
  )
    throw new HttpsError("permission-denied", "Session unavailable.");
  const expect = createHmac("sha256", secret())
    .update(`${kind}:${key}`)
    .digest();
  if (!timingSafeEqual(expect, Buffer.from(mac, "hex")))
    throw new HttpsError("permission-denied", "Session unavailable.");
  return key;
}
export async function liveSubject(
  tx: Transaction,
  subject: string,
  generation?: number,
) {
  const ref = db().doc(`growthSubjects/${subject}`),
    s = await tx.get(ref),
    v = s.data();
  if (
    v &&
    (v.revokedAtMs ||
      v.deletionState ||
      (generation !== undefined && v.generation !== generation))
  )
    throw new HttpsError("permission-denied", "Session unavailable.");
  return { ref, value: v };
}
export async function rate(
  tx: Transaction,
  namespace: string,
  key: string,
  limit: number,
  now = Date.now(),
) {
  const minute = Math.floor(now / 60000),
    ref = db().doc(`feedbackRate/${digest({ namespace, key, minute })}`),
    s = await tx.get(ref),
    count = Number(s.data()?.count ?? 0);
  if (!Number.isSafeInteger(count) || count < 0 || count >= limit)
    throw new HttpsError("resource-exhausted", "Try again later.");
  return () =>
    tx.set(ref, {
      count: count + 1,
      windowStart: minute * 60000,
      expireAt: expiry(now + 2 * DAY),
    });
}
export async function commandReceipt(
  tx: Transaction,
  collection: string,
  who: string,
  requestId: string,
  payload: unknown,
) {
  const ref = db().doc(`${collection}/${digest({ who, requestId })}`),
    fingerprint = digest(payload),
    s = await tx.get(ref),
    v = s.data();
  if (v && v.payloadDigest !== fingerprint)
    throw new HttpsError("already-exists", "This request changed.");
  if (v && v.expireAt.toMillis() <= Date.now())
    throw new HttpsError("failed-precondition", "This request expired.");
  return {
    ref,
    fingerprint,
    result: v?.result as Record<string, unknown> | undefined,
  };
}
export function finish(
  tx: Transaction,
  r: Awaited<ReturnType<typeof commandReceipt>>,
  result: Record<string, unknown>,
  days = 180,
) {
  tx.create(r.ref, {
    payloadDigest: r.fingerprint,
    result,
    committedAt: Date.now(),
    expireAt: expiry(Date.now() + days * DAY),
  });
  return result;
}
export function encodeCursor(query: unknown, value: unknown) {
  return Buffer.from(JSON.stringify({ query: digest(query), value })).toString(
    "base64url",
  );
}
export function decodeCursor<T>(
  cursor: string | undefined,
  query: unknown,
  schema: z.ZodType<T>,
): T | undefined {
  if (!cursor) return;
  try {
    const c = JSON.parse(Buffer.from(cursor, "base64url").toString());
    if (c.query !== digest(query)) throw Error();
    return parse(schema, c.value);
  } catch {
    throw new HttpsError(
      "invalid-argument",
      "This page does not match the filters.",
    );
  }
}
export function safeRef(collection: string, id: string): DocumentReference {
  if (!/^[a-f0-9]{64}$/.test(id))
    throw new HttpsError("invalid-argument", "Invalid reference.");
  return db().doc(`${collection}/${id}`);
}

/** Select consent valid at the source event time; a newer tab must not erase attribution. */
export async function eventSession(
  tx: Transaction,
  account: string,
  activeId: string,
  at: number,
) {
  const active = await tx.get(db().doc(`growthSessions/${activeId}`));
  const valid = (d: FirebaseFirestore.DocumentSnapshot) => {
    const s = d.data();
    return (
      !!s &&
      !s.revoked &&
      s.accountSubjectKey === account &&
      s.startedAt <= at &&
      at <= s.expiresAtMs
    );
  };
  if (valid(active)) return active;
  const prior = await tx.get(
    db()
      .collection("growthSessions")
      .where("linkedAccountSubjectKey", "==", account)
      .where("startedAt", "<=", at)
      .orderBy("startedAt", "desc")
      .limit(20),
  );
  return prior.docs.find(valid) ?? active;
}
