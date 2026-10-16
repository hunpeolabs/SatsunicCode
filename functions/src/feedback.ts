import { onCall, HttpsError } from "firebase-functions/https";
import { getAuth } from "firebase-admin/auth";
import { z } from "zod";
import {
  feedbackChangeInput,
  feedbackListInput,
  feedbackReceiptInput,
  submitFeedbackInput,
  transitionAllowed,
  type FeedbackCase,
} from "../../packages/contracts/src/feedback";
import { managementGrant } from "../../packages/domain/src/studio-management";
import {
  requestId,
  growthScope,
  pageCursor,
} from "../../packages/contracts/src/growth";
import {
  db,
  options,
  parse,
  actor,
  attested,
  enabled,
  staff,
  token,
  tokenKey,
  digest,
  expiry,
  DAY,
  rate,
  commandReceipt,
  finish,
  safeRef,
  decodeCursor,
  encodeCursor,
  liveSubject,
} from "./growth/core";
import type { Transaction } from "firebase-admin/firestore";
import type { CallableRequest } from "firebase-functions/https";
const caseDTO = (
  id: string,
  v: FirebaseFirestore.DocumentData,
): FeedbackCase => ({
  caseRef: id,
  category: v.category,
  feature: v.feature,
  body: v.body,
  rating: v.rating ?? null,
  status: v.status,
  assignee: v.assignee ?? null,
  revision: v.revision,
  createdAt: v.createdAt,
  changedAt: v.changedAt,
});
async function identity(r: CallableRequest, cap: string | undefined) {
  attested(r);
  if (r.auth && r.auth.token.firebase?.sign_in_provider !== "anonymous") {
    const u = await actor(r);
    return { who: `user:${u.uid}`, uid: u.uid, guest: null };
  }
  if (!cap)
    throw new HttpsError("unauthenticated", "A feedback session is required.");
  const key = tokenKey("feedback", cap);
  return { who: `guest:${key}`, uid: null, guest: key };
}
async function validateIdentity(
  tx: Transaction,
  i: Awaited<ReturnType<typeof identity>>,
  allowExpired = false,
) {
  if (i.uid) {
    await liveSubject(tx, digest({ uid: i.uid }));
    return;
  }
  const s = await tx.get(db().doc(`feedbackCapabilities/${i.guest}`)),
    v = s.data();
  if (
    !v ||
    v.revoked ||
    v.expireAt.toMillis() <= Date.now() ||
    (!allowExpired && v.expiresAtMs <= Date.now())
  )
    throw new HttpsError("permission-denied", "Feedback session expired.");
}
export const issueFeedbackCapability = onCall(options, async (r) => {
  attested(r);
  const input = parse(z.object({ requestId }).strict(), r.data),
    cap = token("feedback", input.requestId),
    key = tokenKey("feedback", cap),
    ref = db().doc(`feedbackCapabilities/${key}`);
  return db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    const old = await tx.get(ref);
    if (old.exists) {
      if (old.data()!.expiresAtMs <= Date.now())
        throw new HttpsError("failed-precondition", "Session expired.");
      return {
        schemaVersion: 1,
        capability: cap,
        expiresAt: old.data()!.expiresAtMs,
        limits: { body: 2000 },
      };
    }
    const tick = await rate(tx, "feedback-issue", "global", 60),
      expiresAtMs = Date.now() + 30 * 60000;
    tx.create(ref, {
      issuedAt: Date.now(),
      expiresAtMs,
      revoked: false,
      expireAt: expiry(Date.now() + 180 * DAY),
    });
    tick();
    return {
      schemaVersion: 1,
      capability: cap,
      expiresAt: expiresAtMs,
      limits: { body: 2000 },
    };
  });
});
export const submitFeedback = onCall(options, async (r) => {
  const input = parse(submitFeedbackInput, r.data),
    i = await identity(r, input.capability);
  return db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    const receipt = await commandReceipt(
      tx,
      "feedbackReceipts",
      i.who,
      input.requestId,
      input.input,
    );
    await validateIdentity(tx, i, !!receipt.result);
    if (receipt.result) return receipt.result;
    const tick = await rate(tx, "feedback-submit", i.who, 5),
      global = await rate(tx, "feedback-submit", "global", 100),
      now = Date.now(),
      id = digest({ who: i.who, requestId: input.requestId });
    const value = {
      ...input.input,
      rating: input.input.rating ?? null,
      ownerUid: i.uid,
      scopeKey: input.input.feature,
      status: "new",
      assignee: null,
      revision: 1,
      createdAt: now,
      changedAt: now,
      expireAt: expiry(now + 180 * DAY),
    };
    tx.create(db().doc(`feedbackCases/${id}`), value);
    tx.create(db().doc(`feedbackCases/${id}/feedbackHistory/created`), {
      status: "new",
      note: "",
      actor: i.who,
      ownerUid: i.uid,
      revision: 1,
      at: now,
      expireAt: expiry(now + 180 * DAY),
    });
    tick();
    global();
    return finish(tx, receipt, {
      schemaVersion: 1,
      caseRef: id,
      status: "new",
      revision: 1,
      acceptedAt: now,
    });
  });
});
export const getFeedbackReceipt = onCall(options, async (r) => {
  const input = parse(feedbackReceiptInput, r.data),
    i = await identity(r, input.capability);
  return db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    await validateIdentity(tx, i, true);
    const s = await tx.get(
      db().doc(
        `feedbackReceipts/${digest({ who: i.who, requestId: input.requestId })}`,
      ),
    );
    return {
      schemaVersion: 1,
      state: s.exists
        ? s.data()!.expireAt.toMillis() > Date.now()
          ? "committed"
          : "expired"
        : "not_found",
      ...(s.exists && s.data()!.expireAt.toMillis() > Date.now()
        ? { result: s.data()!.result }
        : {}),
    };
  });
});
export const listFeedback = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(feedbackListInput, r.data),
    filters = { ...q, cursor: undefined },
    cursor = decodeCursor(
      q.cursor,
      filters,
      z.tuple([z.number().int(), z.string().regex(/^[a-f0-9]{64}$/)]),
    );
  return db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    await staff(tx, u.uid, "feedback-manage", q.scope);
    let query: FirebaseFirestore.Query = db().collection("feedbackCases");
    if (q.scope !== "global") query = query.where("scopeKey", "==", q.scope);
    if (q.status) query = query.where("status", "==", q.status);
    if (q.assignee) query = query.where("assignee", "==", q.assignee);
    query = query
      .where("createdAt", ">", Date.now() - 180 * DAY)
      .orderBy("createdAt", "desc")
      .orderBy("__name__", "desc");
    if (cursor) query = query.startAfter(...cursor);
    const s = await tx.get(query.limit(21)),
      last = s.docs[19];
    return {
      schemaVersion: 1,
      items: s.docs
        .slice(0, 20)
        .filter(
          (d) =>
            !d.data().redacted && d.data().expireAt.toMillis() > Date.now(),
        )
        .map((d) => caseDTO(d.id, d.data())),
      nextCursor:
        s.size > 20
          ? encodeCursor(filters, [last!.data().createdAt, last!.id])
          : null,
    };
  });
});
export const getFeedback = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(
      z
        .object({
          caseRef: z.string().regex(/^[a-f0-9]{64}$/),
          historyCursor: pageCursor,
        })
        .strict(),
      r.data,
    ),
    ref = safeRef("feedbackCases", q.caseRef);
  return db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    const s = await tx.get(ref),
      v = s.data();
    if (!v || v.redacted || v.expireAt.toMillis() <= Date.now())
      throw new HttpsError("not-found", "Feedback unavailable.");
    await staff(tx, u.uid, "feedback-manage", v.scopeKey);
    const historyFilter = { caseRef: q.caseRef },
      cursor = decodeCursor(
        q.historyCursor,
        historyFilter,
        z.tuple([z.number(), z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/)]),
      );
    let history: FirebaseFirestore.Query = ref
      .collection("feedbackHistory")
      .orderBy("at", "desc")
      .orderBy("__name__", "desc");
    if (cursor) history = history.startAfter(...cursor);
    const h = await tx.get(history.limit(21)),
      last = h.docs[19];
    return {
      schemaVersion: 1,
      case: caseDTO(s.id, v),
      nextHistoryCursor:
        h.size > 20
          ? encodeCursor(historyFilter, [last!.data().at, last!.id])
          : null,
      history: h.docs.slice(0, 20).map((d) => ({
        status: d.data().status,
        note: d.data().note,
        at: d.data().at,
        revision: d.data().revision,
      })),
    };
  });
});
export const changeFeedback = onCall(options, async (r) => {
  const u = await actor(r),
    input = parse(feedbackChangeInput, r.data),
    ref = safeRef("feedbackCases", input.caseRef);
  if (input.assignee) {
    const target = await getAuth()
      .getUser(input.assignee)
      .catch(() => null);
    if (!target || target.disabled)
      throw new HttpsError("permission-denied", "Assignee unavailable.");
  }
  return db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    const s = await tx.get(ref),
      v = s.data();
    if (!v || v.redacted || v.expireAt.toMillis() <= Date.now())
      throw new HttpsError("not-found", "Feedback unavailable.");
    await staff(tx, u.uid, "feedback-manage", v.scopeKey);
    const receipt = await commandReceipt(
      tx,
      "feedbackReceipts",
      `staff:${u.uid}`,
      input.requestId,
      input,
    );
    if (receipt.result) return receipt.result;
    if (input.expectedRevision !== v.revision)
      throw new HttpsError(
        "aborted",
        "Feedback changed. Reload before saving.",
      );
    if (!transitionAllowed(v.status, input.status, input.note))
      throw new HttpsError(
        "failed-precondition",
        "Choose a valid status and add a note.",
      );
    if (input.assignee)
      await staff(tx, input.assignee, "feedback-manage", v.scopeKey);
    const tick = await rate(tx, "feedback-change", u.uid, 30),
      now = Date.now(),
      revision = v.revision + 1;
    tx.update(ref, {
      status: input.status,
      assignee: input.assignee,
      revision,
      changedAt: now,
    });
    tx.create(
      ref
        .collection("feedbackHistory")
        .doc(digest({ uid: u.uid, requestId: input.requestId })),
      {
        actor: u.uid,
        ownerUid: v.ownerUid,
        status: input.status,
        fromStatus: v.status,
        note: input.note,
        assignee: input.assignee,
        revision,
        at: now,
        expireAt: v.expireAt,
      },
    );
    tick();
    return finish(tx, receipt, {
      schemaVersion: 1,
      caseRef: s.id,
      revision,
      status: input.status,
    });
  });
});

export const listFeedbackAssignees = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(z.object({ scope: growthScope }).strict(), r.data);
  const result = await db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    await staff(tx, u.uid, "feedback-manage", q.scope);
    const grants = await tx.get(
      db()
        .collection("studioManagementAccess")
        .where("active", "==", true)
        .where("permissions", "array-contains", "feedback-manage")
        .limit(100),
    );
    return {
      schemaVersion: 1,
      items: grants.docs.flatMap((d) => {
        const p = managementGrant.safeParse(d.data());
        return p.success &&
          p.data.expiresAtMs > Date.now() &&
          (p.data.tracks.includes("*") || p.data.tracks.includes(q.scope))
          ? [{ uid: d.id, name: d.data().displayName || d.id }]
          : [];
      }),
    };
  });
  const users = result.items.length
    ? await getAuth().getUsers(result.items.map((item) => ({ uid: item.uid })))
    : { users: [] };
  return {
    ...result,
    items: result.items.flatMap((item) => {
      const user = users.users.find((u) => u.uid === item.uid);
      return user && !user.disabled
        ? [
            {
              uid: item.uid,
              name:
                user.displayName?.trim().slice(0, 80) ||
                `Staff ${item.uid.slice(-4)}`,
            },
          ]
        : [];
    }),
  };
});

export const getFeedbackStats = onCall(options, async (r) => {
  const u = await actor(r),
    q = parse(
      z
        .object({
          scope: growthScope,
          days: z.union([z.literal(7), z.literal(30), z.literal(90)]),
        })
        .strict(),
      r.data,
    );
  return db().runTransaction(async (tx) => {
    await enabled(tx, "feedback");
    await staff(tx, u.uid, "feedback-manage", q.scope);
    let base: FirebaseFirestore.Query = db()
      .collection("feedbackCases")
      .where("createdAt", ">=", Date.now() - q.days * DAY)
      .where("expireAt", ">", expiry(Date.now()));
    if (q.scope !== "global") base = base.where("scopeKey", "==", q.scope);
    const statuses = ["new", "reviewing", "planned", "resolved", "declined"],
      ratings = [1, 2, 3, 4, 5];
    const counts = await Promise.all([
      ...statuses.map((s) => tx.get(base.where("status", "==", s).count())),
      ...ratings.map((n) => tx.get(base.where("rating", "==", n).count())),
    ]);
    const rated = ratings.reduce(
        (n, _, i) => n + counts[i + statuses.length]!.data().count,
        0,
      ),
      sum = ratings.reduce(
        (n, rating, i) =>
          n + rating * counts[i + statuses.length]!.data().count,
        0,
      );
    const tick = await rate(tx, "feedback-stats", u.uid, 30);
    tick();
    return {
      schemaVersion: 1,
      asOf: Date.now(),
      days: q.days,
      statuses: statuses.map((status, i) => ({
        status,
        count: counts[i]!.data().count,
      })),
      ratings: ratings.map((rating, i) => ({
        rating,
        count: counts[i + statuses.length]!.data().count,
      })),
      rated,
      average: rated >= 5 ? sum / rated : null,
      suppressed: rated < 5,
    };
  });
});
