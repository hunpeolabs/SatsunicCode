import { createHash } from "node:crypto";
import {
  getFirestore,
  type Transaction,
  type Query,
  type DocumentReference,
} from "firebase-admin/firestore";
import { HttpsError, type CallableRequest } from "firebase-functions/https";
import { z } from "zod";
import {
  managementGrant,
  grantAllows,
  type ManagementGrant,
  type ManagementPermission,
} from "../../packages/domain/src/studio-management";
export const studioLocal = process.env.FUNCTIONS_EMULATOR === "true";
// A Functions emulator may already be running when the local Storage service starts.
// Never let a demo/local file call fall through to the cloud endpoint.
if (studioLocal && !process.env.FIREBASE_STORAGE_EMULATOR_HOST)
  process.env.FIREBASE_STORAGE_EMULATOR_HOST = "127.0.0.1:9199";
export const studioOptions = {
  region: "us-central1",
  enforceAppCheck: !studioLocal,
  maxInstances: 2,
};
export const hash = (v: unknown): string =>
  createHash("sha256").update(JSON.stringify(v)).digest("hex");
export const bytesHash = (v: Uint8Array): string =>
  createHash("sha256").update(v).digest("hex");
export const parse = <T>(schema: z.ZodType<T>, data: unknown): T => {
  const p = schema.safeParse(data);
  if (!p.success) throw new HttpsError("invalid-argument", "Check the fields.");
  return p.data;
};
export function studioIdentity(request: CallableRequest): string {
  if (!request.auth) throw new HttpsError("unauthenticated", "Sign in first.");
  if (
    (request.auth.token.firebase as { sign_in_provider?: string } | undefined)
      ?.sign_in_provider === "anonymous"
  )
    throw new HttpsError("permission-denied", "Account required.");
  if (!studioLocal && process.env.STUDIO_ENABLED !== "true")
    throw new HttpsError("unavailable", "Studio is not activated.");
  return request.auth.uid;
}
export function recentLogin(request: CallableRequest) {
  if (
    !request.auth ||
    Date.now() / 1000 - Number(request.auth.token.auth_time ?? 0) > 900
  )
    throw new HttpsError("unauthenticated", "Sign in again to continue.");
}
export async function readManagement(
  tx: Transaction,
  uid: string,
): Promise<ManagementGrant | null> {
  const s = await tx.get(getFirestore().doc(`studioManagementAccess/${uid}`));
  const p = managementGrant.safeParse(s.data());
  return p.success && p.data.active && p.data.expiresAtMs > Date.now()
    ? p.data
    : null;
}
export async function requireManagement(
  tx: Transaction,
  uid: string,
  permission: ManagementPermission,
  track?: string,
  org?: string,
): Promise<ManagementGrant> {
  const g = await readManagement(tx, uid);
  if (!grantAllows(g, permission, track, org))
    throw new HttpsError("permission-denied", "Access required.");
  if (org) {
    const m = await tx.get(
      getFirestore().doc(`organizations/${org}/members/${uid}`),
    );
    if (
      !m.exists ||
      m.data()?.active !== true ||
      Number(m.data()?.expiresAtMs ?? 0) <= Date.now()
    )
      throw new HttpsError(
        "permission-denied",
        "Organization access required.",
      );
  }
  return g!;
}
export function scopeQuery(
  q: Query,
  g: ManagementGrant,
  field = "track",
): Query {
  return g.tracks.includes("*") ? q : q.where(field, "in", g.tracks);
}
export async function receipt(
  tx: Transaction,
  uid: string,
  command: { requestId: string },
  module: string,
): Promise<{
  ref: DocumentReference;
  fingerprint: string;
  result?: Record<string, unknown>;
  rateRef: DocumentReference;
  rateCount: number;
  rateWindow: number;
}> {
  const ref = getFirestore().doc(
      `studioManagementReceipts/${uid}-${command.requestId}`,
    ),
    fingerprint = hash({ module, command }),
    s = await tx.get(ref);
  if (s.exists && s.data()?.fingerprint !== fingerprint)
    throw new HttpsError("already-exists", "Request changed.");
  const rateRef = getFirestore().doc(`studioManagementRate/${uid}`),
    rate = await tx.get(rateRef),
    rateWindow = Math.floor(Date.now() / 60000),
    rateCount =
      rate.data()?.window === rateWindow ? Number(rate.data()?.count ?? 0) : 0;
  if (!s.exists && rateCount >= 60)
    throw new HttpsError(
      "resource-exhausted",
      "Too many changes. Wait a minute.",
    );
  return {
    ref,
    fingerprint,
    rateRef,
    rateCount,
    rateWindow,
    ...(s.exists
      ? { result: s.data()!.result as Record<string, unknown> }
      : {}),
  };
}
export function finish(
  tx: Transaction,
  r: Awaited<ReturnType<typeof receipt>>,
  result: Record<string, unknown>,
  event: {
    actorUid: string;
    module: string;
    action: string;
    resourceId: string;
    revision: number;
    track?: string;
    orgId?: string;
    orgs?: string[];
    tracks?: string[];
  },
) {
  tx.set(r.rateRef, { window: r.rateWindow, count: r.rateCount + 1 });
  tx.create(r.ref, { fingerprint: r.fingerprint, result, atMs: Date.now() });
  tx.create(getFirestore().doc(`studioManagementAudit/${hash(r.ref.id)}`), {
    ...event,
    atMs: Date.now(),
  });
  return result;
}
export function checkRevision(actual: number, expected: number) {
  if (actual !== expected)
    throw new HttpsError(
      "aborted",
      "This item changed. Reload before continuing.",
    );
}
export function pageQuery(q: Query, cursor?: string): Query {
  const sorted = q.orderBy("__name__");
  return (cursor ? sorted.startAfter(cursor) : sorted).limit(21);
}
export function pageResult<T>(
  docs: { id: string; data(): unknown }[],
  map: (data: unknown, id: string) => T,
): { items: T[]; cursor: string | null } {
  return {
    items: docs.slice(0, 20).map((d) => map(d.data(), d.id)),
    cursor: docs.length > 20 ? docs[19]!.id : null,
  };
}

export const timeCursor = z.string().max(300);
export function timePageQuery(q: Query, cursor?: string): Query {
  let sorted = q.orderBy("atMs").orderBy("__name__");
  if (cursor) {
    let value: unknown;
    try {
      value = JSON.parse(Buffer.from(cursor, "base64url").toString("utf8"));
    } catch {
      throw new HttpsError("invalid-argument", "Invalid page.");
    }
    const c = parse(
      z
        .object({
          atMs: z.number().int().nonnegative(),
          id: z.string().regex(/^[a-zA-Z0-9-]{1,160}$/),
        })
        .strict(),
      value,
    );
    sorted = sorted.startAfter(c.atMs, c.id);
  }
  return sorted.limit(21);
}
export function timePageResult<T>(
  docs: { id: string; data(): unknown }[],
  map: (data: unknown, id: string) => T,
) {
  const p = pageResult(docs, map);
  const last = docs[19];
  return {
    ...p,
    cursor:
      docs.length > 20 && last
        ? Buffer.from(
            JSON.stringify({
              atMs: (last.data() as { atMs: number }).atMs,
              id: last.id,
            }),
          ).toString("base64url")
        : null,
  };
}
