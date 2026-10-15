import { randomBytes, createHash } from "node:crypto";
import { getAuth } from "firebase-admin/auth";
import { getFirestore, type Transaction } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { z } from "zod";
import { studioId } from "../../packages/domain/src/studio-projects";
import {
  managementGrant,
  canDelegate,
  grantAllows,
  type ManagementGrant,
  revisionCommand,
} from "../../packages/domain/src/studio-management";
import {
  studioOptions,
  studioIdentity,
  recentLogin,
  parse,
  requireManagement,
  readManagement,
  receipt,
  finish,
  checkRevision,
  pageQuery,
} from "./studio-core";
interface AccessProposal {
  id: string;
  proposerUid: string;
  targetUid: string;
  targetName?: string;
  action: "grant" | "revoke";
  grant: ManagementGrant;
  expectedTargetRevision: number;
  revision: number;
  reason: string;
  status: "pending" | "approved" | "rejected" | "applied";
  approvedBy?: string;
  atMs: number;
}
const grantScope = (g: ManagementGrant) => [
  ...g.tracks.map((t) => `track:${t}`),
  ...g.orgs.map((o) => `org:${o}`),
];
function scopeContains(g: ManagementGrant, scope: string) {
  return scope.startsWith("track:")
    ? g.tracks.includes("*") || g.tracks.includes(scope.slice(6))
    : g.orgs.includes(scope.slice(4));
}
async function quorum(
  tx: Transaction,
  scopes: string[],
  target?: { uid: string; grant: ManagementGrant },
) {
  const db = getFirestore(),
    registry = await tx.get(db.doc("studioAccessPolicy/current"));
  const ids = z
    .array(studioId)
    .min(2)
    .max(30)
    .safeParse(registry.data()?.adminUids);
  if (!ids.success)
    throw new HttpsError(
      "failed-precondition",
      "Access recovery requires an approved administrator.",
    );
  const grants = await Promise.all(
    ids.data.map(async (uid) => ({
      uid,
      grant: target?.uid === uid ? target.grant : await readManagement(tx, uid),
    })),
  );
  const membership = new Map<string, boolean>();
  for (const scope of scopes.filter((s) => s.startsWith("org:")))
    for (const row of grants) {
      const m = await tx.get(
        db.doc(`organizations/${scope.slice(4)}/members/${row.uid}`),
      );
      membership.set(
        `${scope}-${row.uid}`,
        m.data()?.active === true &&
          Number(m.data()?.expiresAtMs ?? 0) > Date.now(),
      );
    }
  for (const s of scopes)
    if (
      grants.filter(
        (row) =>
          grantAllows(row.grant, "access") &&
          scopeContains(row.grant!, s) &&
          (!s.startsWith("org:") || membership.get(`${s}-${row.uid}`)),
      ).length < 2
    )
      throw new HttpsError(
        "failed-precondition",
        "Two active administrators are required in this scope.",
      );
  return {
    registry,
    adminUids: ids.data,
    revision: Number(registry.data()?.revision ?? 0),
  };
}
async function proposalAccess(
  tx: Transaction,
  uid: string,
  p: AccessProposal,
  permission = true,
) {
  const g = await requireManagement(tx, uid, "access");
  if (!canDelegate(g, p.grant))
    throw new HttpsError("permission-denied", "Cannot delegate this access.");
  const old = await tx.get(
    getFirestore().doc(`studioManagementAccess/${p.targetUid}`),
  );
  const oldGrant = old.exists ? (old.data() as ManagementGrant) : null;
  if (oldGrant && !canManageExisting(g, oldGrant))
    throw new HttpsError("permission-denied", "Target scope changed.");
  for (const org of [...new Set([...p.grant.orgs, ...(oldGrant?.orgs ?? [])])])
    await requireManagement(tx, uid, "access", undefined, org);
  if (permission && [p.proposerUid, p.targetUid].includes(uid))
    throw new HttpsError(
      "permission-denied",
      "An independent administrator must decide.",
    );
  return g;
}
export const listStudioStaff = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z.object({ cursor: z.string().max(300).optional() }).strict(),
      request.data,
    ),
    db = getFirestore();
  const result = await db.runTransaction(async (tx) => {
    const grant = await requireManagement(tx, uid, "access"),
      rows = await tx.get(
        pageQuery(
          db.collection("studioManagementAccess"),
          await decodeAccessCursor(tx, uid, c.cursor),
        ),
      ),
      items: { uid: string; grant: ManagementGrant }[] = [];
    for (const d of rows.docs.slice(0, 20))
      if (await visibleGrant(tx, uid, grant, d.data() as ManagementGrant))
        items.push({ uid: d.id, grant: d.data() as ManagementGrant });
    return {
      items,
      cursor:
        rows.size > 20 ? encodeAccessCursor(tx, uid, rows.docs[19]!.id) : null,
      checkedAtMs: Date.now(),
    };
  });
  const users = result.items.length
    ? (await getAuth().getUsers(result.items.map((x) => ({ uid: x.uid }))))
        .users
    : [];
  await db.runTransaction(async (tx) => {
    const grant = await requireManagement(tx, uid, "access");
    for (const item of result.items)
      if (!(await visibleGrant(tx, uid, grant, item.grant)))
        throw new HttpsError("permission-denied", "Access changed.");
  });
  return {
    ...result,
    items: result.items.map((x) => ({
      ...x,
      name:
        users.find((u) => u.uid === x.uid)?.displayName ??
        users.find((u) => u.uid === x.uid)?.email ??
        "Staff",
    })),
  };
});
export const listStudioAccessRequests = onCall(
  studioOptions,
  async (request) => {
    const uid = studioIdentity(request),
      c = parse(
        z.object({ cursor: z.string().max(300).optional() }).strict(),
        request.data,
      ),
      db = getFirestore();
    return db.runTransaction(async (tx) => {
      const g = await requireManagement(tx, uid, "access"),
        rows = await tx.get(
          pageQuery(
            db.collection("studioAccessRequests"),
            await decodeAccessCursor(tx, uid, c.cursor),
          ),
        );
      const items: AccessProposal[] = [];
      for (const d of rows.docs.slice(0, 20)) {
        const p = d.data() as AccessProposal;
        const target = await tx.get(
          db.doc(`studioManagementAccess/${p.targetUid}`),
        );
        if (
          (await visibleGrant(tx, uid, g, p.grant)) &&
          (!target.exists ||
            (await visibleGrant(tx, uid, g, target.data() as ManagementGrant)))
        )
          items.push({
            ...p,
            currentGrant: target.exists
              ? (target.data() as ManagementGrant)
              : null,
          } as AccessProposal);
      }
      return {
        items,
        cursor:
          rows.size > 20
            ? encodeAccessCursor(tx, uid, rows.docs[19]!.id)
            : null,
      };
    });
  },
);
export const proposeStudioAccess = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  recentLogin(request);
  const c = parse(
      z
        .object({
          ...revisionCommand,
          targetUid: studioId,
          action: z.enum(["grant", "revoke"]),
          grant: managementGrant,
          reason: z.string().trim().min(5).max(1000),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  if (uid === c.targetUid)
    throw new HttpsError("permission-denied", "Cannot change your own access.");
  await db.runTransaction(async (tx) => {
    await requireManagement(tx, uid, "access");
  });
  const targetUser = await getAuth()
    .getUser(c.targetUid)
    .catch(() => {
      throw new HttpsError("invalid-argument", "Choose an existing account.");
    });
  return db.runTransaction(async (tx) => {
    const g = await requireManagement(tx, uid, "access"),
      target = await tx.get(db.doc(`studioManagementAccess/${c.targetUid}`)),
      targetRevision = Number(target.data()?.revision ?? 0);
    if (
      !canDelegate(g, c.grant) ||
      c.grant.expiresAtMs <= Date.now() ||
      c.grant.revision !== targetRevision + 1
    )
      throw new HttpsError("permission-denied", "Cannot delegate this access.");
    if (
      (c.action === "revoke" && !target.exists) ||
      (target.exists && !canManageExisting(g, target.data() as ManagementGrant))
    )
      throw new HttpsError(
        "permission-denied",
        "Target access is outside your scope.",
      );
    for (const org of [
      ...new Set([
        ...c.grant.orgs,
        ...(target.exists ? (target.data() as ManagementGrant).orgs : []),
      ]),
    ])
      await requireManagement(tx, uid, "access", undefined, org);
    if (
      c.action === "revoke" &&
      target.exists &&
      JSON.stringify([...grantScope(c.grant)].sort()) !==
        JSON.stringify([...grantScope(target.data() as ManagementGrant)].sort())
    )
      throw new HttpsError(
        "invalid-argument",
        "Revoke the current scope without narrowing it.",
      );
    await quorum(tx, [
      ...new Set([
        ...grantScope(c.grant),
        ...(target.exists ? grantScope(target.data() as ManagementGrant) : []),
      ]),
    ]);
    const r = await receipt(tx, uid, c, "access-propose");
    if (r.result) return r.result;
    checkRevision(targetRevision, c.expectedRevision);
    const p: AccessProposal = {
      id: c.requestId,
      proposerUid: uid,
      targetUid: c.targetUid,
      targetName: targetUser.displayName ?? targetUser.email ?? "Staff",
      action: c.action,
      grant: { ...c.grant, active: c.action === "grant" },
      expectedTargetRevision: targetRevision,
      revision: 1,
      reason: c.reason,
      status: "pending",
      atMs: Date.now(),
    };
    tx.create(db.doc(`studioAccessRequests/${p.id}`), p);
    return finish(
      tx,
      r,
      { id: p.id, revision: 1 },
      {
        actorUid: uid,
        module: "access",
        orgs: p.grant.orgs,
        tracks: p.grant.tracks,
        action: "propose",
        resourceId: p.id,
        revision: 1,
      },
    );
  });
});
async function applyProposal(
  tx: Transaction,
  p: AccessProposal,
  policy: Awaited<ReturnType<typeof quorum>>,
) {
  const db = getFirestore(),
    previous = await tx.get(db.doc(`studioManagementAccess/${p.targetUid}`));
  checkRevision(
    Number(previous.data()?.revision ?? 0),
    p.expectedTargetRevision,
  );
  const old = previous.exists ? (previous.data() as ManagementGrant) : null;
  const memberships = await Promise.all(
    [...new Set([...(old?.orgs ?? []), ...p.grant.orgs])].map(async (org) => ({
      org,
      snap: await tx.get(db.doc(`organizations/${org}/members/${p.targetUid}`)),
    })),
  );
  const ids =
    p.grant.permissions.includes("access") && p.grant.active
      ? [...new Set([...policy.adminUids, p.targetUid])]
      : policy.adminUids;
  if (ids.length > 30)
    throw new HttpsError(
      "resource-exhausted",
      "Administrator registry is full.",
    );
  tx.set(db.doc(`studioManagementAccess/${p.targetUid}`), p.grant);
  for (const m of memberships) {
    const allowed = p.grant.active && p.grant.orgs.includes(m.org);
    tx.set(m.snap.ref, {
      ...(m.snap.data() ?? {}),
      active: allowed,
      expiresAtMs: allowed ? p.grant.expiresAtMs : Date.now(),
      source: "studio-access",
      revision: Number(m.snap.data()?.revision ?? 0) + 1,
    });
  }
  tx.set(policy.registry.ref, {
    adminUids: ids,
    revision: policy.revision + 1,
    checkedAtMs: Date.now(),
  });
}
export const decideStudioAccess = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  recentLogin(request);
  const c = parse(
      z
        .object({
          ...revisionCommand,
          id: studioId,
          approve: z.boolean(),
          reason: z.string().trim().min(5).max(1000),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioAccessRequests/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Request not found.");
    const p = s.data() as AccessProposal;
    await proposalAccess(tx, uid, p);
    await proposalAccess(tx, p.proposerUid, p, false);
    const currentTarget = await tx.get(
      db.doc(`studioManagementAccess/${p.targetUid}`),
    );
    const scopes = [
      ...new Set([
        ...grantScope(p.grant),
        ...(currentTarget.exists
          ? grantScope(currentTarget.data() as ManagementGrant)
          : []),
      ]),
    ];
    const policy = await quorum(
      tx,
      scopes,
      c.approve ? { uid: p.targetUid, grant: p.grant } : undefined,
    );
    const r = await receipt(tx, uid, c, "access-decide");
    if (r.result) return r.result;
    checkRevision(p.revision, c.expectedRevision);
    if (p.status !== "pending")
      throw new HttpsError(
        "failed-precondition",
        "This request was already decided.",
      );
    if (c.approve && p.action === "revoke") await applyProposal(tx, p, policy);
    tx.update(s.ref, {
      revision: p.revision + 1,
      status: !c.approve
        ? "rejected"
        : p.action === "revoke"
          ? "applied"
          : "approved",
      approvedBy: uid,
      decisionReason: c.reason,
    });
    return finish(
      tx,
      r,
      { id: p.id, revision: p.revision + 1 },
      {
        actorUid: uid,
        module: "access",
        orgs: p.grant.orgs,
        tracks: p.grant.tracks,
        action: c.approve ? "approve" : "reject",
        resourceId: p.id,
        revision: p.revision + 1,
      },
    );
  });
});
const tokenHash = (token: string) =>
  createHash("sha256").update(token).digest("hex");
export const createStudioAccessLink = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  recentLogin(request);
  const c = parse(
      z.object({ ...revisionCommand, id: studioId }).strict(),
      request.data,
    ),
    token = randomBytes(32).toString("hex"),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioAccessRequests/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Request not found.");
    const p = s.data() as AccessProposal;
    await proposalAccess(tx, uid, p, false);
    if (uid !== p.proposerUid && uid !== p.approvedBy)
      throw new HttpsError(
        "permission-denied",
        "Request participant required.",
      );
    if (p.status !== "approved" || !p.approvedBy)
      throw new HttpsError("failed-precondition", "Approval required.");
    await proposalAccess(tx, p.approvedBy, p);
    const r = await receipt(tx, uid, c, "access-link");
    if (r.result)
      throw new HttpsError(
        "already-exists",
        "This link was issued. Revoke it before replacing.",
      );
    checkRevision(p.revision, c.expectedRevision);
    const policy = await quorum(tx, grantScope(p.grant));
    const expiresAtMs = Math.min(Date.now() + 86400000, p.grant.expiresAtMs);
    if (expiresAtMs <= Date.now())
      throw new HttpsError("failed-precondition", "Grant expired.");
    tx.set(db.doc(`studioAccessLinks/${p.id}`), {
      tokenHash: tokenHash(token),
      targetUid: p.targetUid,
      expiresAtMs,
      status: "active",
      proposalRevision: p.revision + 1,
    });
    tx.update(s.ref, { revision: p.revision + 1 });
    tx.update(policy.registry.ref, { revision: policy.revision + 1 });
    finish(
      tx,
      r,
      { id: p.id, revision: p.revision + 1 },
      {
        actorUid: uid,
        module: "access",
        orgs: p.grant.orgs,
        tracks: p.grant.tracks,
        action: "link",
        resourceId: p.id,
        revision: p.revision + 1,
      },
    );
    return { id: p.id, token, expiresAtMs, revision: p.revision + 1 };
  });
});
export const revokeStudioAccessLink = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  recentLogin(request);
  const c = parse(
      z.object({ ...revisionCommand, id: studioId }).strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioAccessRequests/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Request not found.");
    const p = s.data() as AccessProposal;
    await proposalAccess(tx, uid, p, false);
    const link = await tx.get(db.doc(`studioAccessLinks/${p.id}`)),
      r = await receipt(tx, uid, c, "access-link-revoke");
    if (r.result) return r.result;
    checkRevision(p.revision, c.expectedRevision);
    if (!link.exists || link.data()?.status !== "active")
      throw new HttpsError("failed-precondition", "No active link.");
    tx.update(link.ref, { status: "revoked" });
    tx.update(s.ref, { revision: p.revision + 1 });
    return finish(
      tx,
      r,
      { revision: p.revision + 1 },
      {
        actorUid: uid,
        module: "access",
        orgs: p.grant.orgs,
        tracks: p.grant.tracks,
        action: "revoke-link",
        resourceId: p.id,
        revision: p.revision + 1,
      },
    );
  });
});
export const redeemStudioAccessLink = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  recentLogin(request);
  const c = parse(
      z
        .object({
          requestId: z.string().uuid(),
          id: studioId,
          token: z.string().regex(/^[a-f0-9]{64}$/),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const [s, link] = await Promise.all([
      tx.get(db.doc(`studioAccessRequests/${c.id}`)),
      tx.get(db.doc(`studioAccessLinks/${c.id}`)),
    ]);
    if (!s.exists || !link.exists)
      throw new HttpsError("permission-denied", "Invalid access link.");
    const p = s.data() as AccessProposal;
    if (
      p.targetUid !== uid ||
      !["approved", "applied"].includes(p.status) ||
      !p.approvedBy ||
      link.data()?.tokenHash !== tokenHash(c.token) ||
      link.data()?.expiresAtMs <= Date.now()
    )
      throw new HttpsError(
        "permission-denied",
        "Access link expired or changed.",
      );
    await proposalAccess(tx, p.proposerUid, p, false);
    await proposalAccess(tx, p.approvedBy, p);
    const currentTarget = await tx.get(db.doc(`studioManagementAccess/${uid}`));
    const scopes = [
      ...new Set([
        ...grantScope(p.grant),
        ...(currentTarget.exists
          ? grantScope(currentTarget.data() as ManagementGrant)
          : []),
      ]),
    ];
    const policy = await quorum(tx, scopes, { uid, grant: p.grant });
    const r = await receipt(tx, uid, c, "access-redeem");
    if (r.result) {
      const active = await readManagement(tx, uid);
      if (!active || active.revision !== p.grant.revision)
        throw new HttpsError("permission-denied", "Access changed.");
      return r.result;
    }
    if (
      p.status !== "approved" ||
      link.data()?.proposalRevision !== p.revision ||
      link.data()?.status !== "active"
    )
      throw new HttpsError(
        "failed-precondition",
        "Access link already used or revoked.",
      );
    await applyProposal(tx, p, policy);
    tx.update(link.ref, { status: "used", usedAtMs: Date.now() });
    tx.update(s.ref, { status: "applied", revision: p.revision + 1 });
    return finish(
      tx,
      r,
      { revision: p.revision + 1 },
      {
        actorUid: uid,
        module: "access",
        orgs: p.grant.orgs,
        tracks: p.grant.tracks,
        action: "redeem",
        resourceId: p.id,
        revision: p.revision + 1,
      },
    );
  });
});

function encodeAccessCursor(tx: Transaction, uid: string, id: string) {
  const token = randomBytes(24).toString("hex");
  tx.create(getFirestore().doc(`studioPageCursors/${token}`), {
    uid,
    id,
    expiresAtMs: Date.now() + 3600000,
  });
  return token;
}
async function decodeAccessCursor(
  tx: Transaction,
  uid: string,
  cursor?: string,
) {
  if (!cursor) return undefined;
  if (!/^[a-f0-9]{48}$/.test(cursor))
    throw new HttpsError("invalid-argument", "Invalid page.");
  const s = await tx.get(getFirestore().doc(`studioPageCursors/${cursor}`));
  if (s.data()?.uid !== uid || Number(s.data()?.expiresAtMs ?? 0) <= Date.now())
    throw new HttpsError("failed-precondition", "Reload this list.");
  return s.data()!.id as string;
}

async function visibleGrant(
  tx: Transaction,
  uid: string,
  actor: ManagementGrant,
  target: ManagementGrant,
) {
  if (!canManageExisting(actor, target)) return false;
  for (const org of target.orgs) {
    const m = await tx.get(
      getFirestore().doc(`organizations/${org}/members/${uid}`),
    );
    if (
      m.data()?.active !== true ||
      Number(m.data()?.expiresAtMs ?? 0) <= Date.now()
    )
      return false;
  }
  return true;
}
export const lookupStudioAccount = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  recentLogin(request);
  const c = parse(
      z.object({ identifier: z.string().trim().min(1).max(254) }).strict(),
      request.data,
    ),
    db = getFirestore();
  await db.runTransaction(async (tx) => {
    await requireManagement(tx, uid, "access");
  });
  const user = await (
    c.identifier.includes("@")
      ? getAuth().getUserByEmail(c.identifier)
      : getAuth().getUser(c.identifier)
  ).catch(() => {
    throw new HttpsError("not-found", "Account not found.");
  });
  return db.runTransaction(async (tx) => {
    const g = await requireManagement(tx, uid, "access"),
      s = await tx.get(db.doc(`studioManagementAccess/${user.uid}`));
    if (
      s.exists &&
      !(await visibleGrant(tx, uid, g, s.data() as ManagementGrant))
    )
      throw new HttpsError(
        "permission-denied",
        "Account is outside your scope.",
      );
    return {
      uid: user.uid,
      name: user.displayName ?? c.identifier,
      grant: s.exists ? s.data() : null,
    };
  });
});

function canManageExisting(actor: ManagementGrant, target: ManagementGrant) {
  return canDelegate(actor, {
    ...target,
    expiresAtMs: Math.min(target.expiresAtMs, actor.expiresAtMs),
  });
}
