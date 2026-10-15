import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { HttpsError, onCall } from "firebase-functions/https";
import { z } from "zod";
import { studioId } from "../../packages/domain/src/studio-projects";
import {
  supportInput,
  revisionCommand,
  type SupportCase,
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
export const openOwnSupportCase = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z.object({ requestId: z.string().uuid(), input: supportInput }).strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const r = await receipt(tx, uid, c, "support-open");
    if (r.result) return r.result;
    const version = await tx.get(
      db.doc(`publicStudioVersions/${c.input.versionKey}`),
    );
    if (!version.exists || version.data()?.input.track !== c.input.track)
      throw new HttpsError(
        "failed-precondition",
        "Select your learning version.",
      );
    const value: SupportCase = {
      id: c.requestId,
      ownerUid: uid,
      ...c.input,
      status: "open",
      revision: 1,
      atMs: Date.now(),
      changedAtMs: Date.now(),
    };
    tx.create(db.doc(`studioSupportCases/${c.requestId}`), value);
    return finish(
      tx,
      r,
      { id: c.requestId, revision: 1 },
      {
        actorUid: uid,
        module: "support",
        action: "open",
        resourceId: c.requestId,
        revision: 1,
        track: c.input.track,
      },
    );
  });
});
const filters = z.object({ cursor: studioId.optional() }).strict();
export const listSupportTriage = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(filters, request.data),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const g = await requireManagement(tx, uid, "support-dispatch"),
      rows = await tx.get(
        pageQuery(
          scopeQuery(db.collection("studioSupportCases"), g).where(
            "status",
            "==",
            "open",
          ),
          c.cursor,
        ),
      );
    return pageResult(rows.docs, (d, id) => {
      const c = d as SupportCase;
      return {
        id,
        category: c.category,
        track: c.track,
        versionKey: c.versionKey,
        atMs: c.atMs,
        status: c.status,
        revision: c.revision,
        assigned: !!c.assigneeUid,
      };
    });
  });
});
export const listAssignedSupportCases = onCall(
  studioOptions,
  async (request) => {
    const uid = studioIdentity(request),
      c = parse(filters, request.data),
      db = getFirestore();
    return db.runTransaction(async (tx) => {
      const g = await requireManagement(tx, uid, "support"),
        rows = await tx.get(
          pageQuery(
            scopeQuery(db.collection("studioSupportCases"), g).where(
              "assigneeUid",
              "==",
              uid,
            ),
            c.cursor,
          ),
        );
      return pageResult(rows.docs, (d, id) => {
        const s = d as SupportCase;
        return {
          id,
          category: s.category,
          track: s.track,
          status: s.status,
          revision: s.revision,
          atMs: s.atMs,
          accessUntilMs: s.accessUntilMs,
          assigned: !!s.assigneeUid,
        };
      });
    });
  },
);
export const listOwnSupportCases = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(filters, request.data);
  const rows = await pageQuery(
    getFirestore()
      .collection("studioSupportCases")
      .where("ownerUid", "==", uid),
    c.cursor,
  ).get();
  return pageResult(rows.docs, (d, id) => {
    const s = d as SupportCase;
    return {
      id,
      category: s.category,
      track: s.track,
      status: s.status,
      revision: s.revision,
      atMs: s.atMs,
      assigned: !!s.assigneeUid,
    };
  });
});
export const assignSupportCase = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          ...revisionCommand,
          id: studioId,
          assigneeUid: studioId,
          accessUntilMs: z.number().int().positive(),
          reason: z.string().trim().min(5).max(1000),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  await db.runTransaction(async (tx) => {
    const value = await tx.get(db.doc(`studioSupportCases/${c.id}`));
    if (!value.exists) throw new HttpsError("not-found", "Request not found.");
    await requireManagement(tx, uid, "support-dispatch", value.data()!.track);
    await requireManagement(tx, c.assigneeUid, "support", value.data()!.track);
  });
  const assigneeName =
    (await getAuth().getUser(c.assigneeUid)).displayName?.slice(0, 120) ?? null;
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioSupportCases/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Request not found.");
    const value = s.data() as SupportCase;
    const dispatcher = await requireManagement(
        tx,
        uid,
        "support-dispatch",
        value.track,
      ),
      assignee = await requireManagement(
        tx,
        c.assigneeUid,
        "support",
        value.track,
      );
    if (
      c.assigneeUid === value.ownerUid ||
      c.accessUntilMs <= Date.now() ||
      c.accessUntilMs >
        Math.min(
          dispatcher.expiresAtMs,
          assignee.expiresAtMs,
          Date.now() + 7 * 86400000,
        )
    )
      throw new HttpsError(
        "invalid-argument",
        "Access may last up to 7 days within both grants.",
      );
    const r = await receipt(tx, uid, c, "support-assign");
    if (r.result) return r.result;
    checkRevision(value.revision, c.expectedRevision);
    tx.create(s.ref.collection("assignments").doc(c.requestId), {
      reason: c.reason,
      previousAssigneeUid: value.assigneeUid ?? null,
      assigneeUid: c.assigneeUid,
      actorUid: uid,
      accessUntilMs: c.accessUntilMs,
      atMs: Date.now(),
    });
    tx.update(s.ref, {
      assigneeUid: c.assigneeUid,
      assigneeName,
      accessUntilMs: c.accessUntilMs,
      revision: value.revision + 1,
      changedAtMs: Date.now(),
    });
    return finish(
      tx,
      r,
      { id: c.id, revision: value.revision + 1 },
      {
        actorUid: uid,
        module: "support",
        action: "assign",
        resourceId: c.id,
        revision: value.revision + 1,
        track: value.track,
      },
    );
  });
});
async function caseAccess(
  tx: Parameters<typeof requireManagement>[0],
  uid: string,
  c: SupportCase,
) {
  if (c.ownerUid === uid) return false;
  await requireManagement(tx, uid, "support", c.track);
  if (c.assigneeUid !== uid || Number(c.accessUntilMs ?? 0) <= Date.now())
    throw new HttpsError(
      "permission-denied",
      "Assigned support access required.",
    );
  return true;
}
export const getSupportCase = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z.object({ id: studioId, notesCursor: timeCursor.optional() }).strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioSupportCases/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Request not found.");
    const value = s.data() as SupportCase,
      staff = await caseAccess(tx, uid, value);
    const query = staff
      ? s.ref.collection("notes")
      : s.ref.collection("notes").where("internal", "==", false);
    const [notes, enrollment, work] = await Promise.all([
      tx.get(timePageQuery(query, c.notesCursor)),
      tx.get(
        db
          .collection(`users/${value.ownerUid}/studioEnrollments`)
          .where("versionKey", "==", value.versionKey)
          .limit(1),
      ),
      tx.get(
        db
          .collection(`users/${value.ownerUid}/projectWork`)
          .where("versionKey", "==", value.versionKey)
          .limit(1),
      ),
    ]);
    return {
      case: {
        id: value.id,
        category: value.category,
        track: value.track,
        versionKey: value.versionKey,
        message: value.message,
        status: value.status,
        revision: value.revision,
        atMs: value.atMs,
        changedAtMs: value.changedAtMs,
        assigned: !!value.assigneeUid,
        assigneeName: (s.data()?.assigneeName as string | null) ?? null,
        ...(staff ? { accessUntilMs: value.accessUntilMs } : {}),
      },
      notes: timePageResult(notes.docs, (d, id) => {
        const n = d as {
          body: string;
          internal: boolean;
          atMs: number;
          actorUid: string;
        };
        return {
          id,
          body: n.body,
          internal: n.internal,
          atMs: n.atMs,
          speaker:
            n.actorUid === uid
              ? "you"
              : n.actorUid === value.ownerUid
                ? "learner"
                : "support",
        };
      }),
      progress: {
        source: "self-reported",
        enrollment: enrollment.docs.map((d) => ({
          versionKey: d.data().versionKey,
          nodeStatus: d.data().nodeStatus,
          changedAtMs: d.data().changedAtMs,
        })),
        projects: work.docs.map((d) => ({
          versionKey: d.data().versionKey,
          milestoneIds: d.data().milestoneIds,
          changedAtMs: d.data().changedAtMs,
        })),
      },
    };
  });
});
export const changeSupportCase = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          ...revisionCommand,
          id: studioId,
          action: z.enum(["note", "close", "reopen"]),
          body: z.string().trim().max(3000),
          internal: z.boolean().default(false),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const s = await tx.get(db.doc(`studioSupportCases/${c.id}`));
    if (!s.exists) throw new HttpsError("not-found", "Request not found.");
    const value = s.data() as SupportCase,
      staff = await caseAccess(tx, uid, value);
    if (!staff && c.internal)
      throw new HttpsError("permission-denied", "Staff note required.");
    const r = await receipt(tx, uid, c, "support-change");
    if (r.result) return r.result;
    checkRevision(value.revision, c.expectedRevision);
    if (
      !c.body ||
      (c.action === "close" && value.status === "closed") ||
      (c.action === "reopen" && value.status !== "closed")
    )
      throw new HttpsError(
        "failed-precondition",
        "Check request status and message.",
      );
    tx.create(s.ref.collection("notes").doc(c.requestId), {
      body: c.body,
      internal: c.internal,
      actorUid: uid,
      atMs: Date.now(),
    });
    tx.update(s.ref, {
      revision: value.revision + 1,
      status:
        c.action === "close"
          ? "closed"
          : c.action === "reopen"
            ? "open"
            : value.status,
      changedAtMs: Date.now(),
    });
    return finish(
      tx,
      r,
      { id: c.id, revision: value.revision + 1 },
      {
        actorUid: uid,
        module: "support",
        action: c.action,
        resourceId: c.id,
        revision: value.revision + 1,
        track: value.track,
      },
    );
  });
});
