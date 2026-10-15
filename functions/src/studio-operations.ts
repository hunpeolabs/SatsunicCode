import { randomBytes } from "node:crypto";
import { getFirestore } from "firebase-admin/firestore";
import { onCall, HttpsError } from "firebase-functions/https";
import { z } from "zod";
import { studioId } from "../../packages/domain/src/studio-projects";
import { type ManagementPermission } from "../../packages/domain/src/studio-management";
import {
  studioOptions,
  studioIdentity,
  parse,
  requireManagement,
  readManagement,
  scopeQuery,
  studioLocal,
  timeCursor,
  hash,
} from "./studio-core";
const modulePermissions: Record<string, ManagementPermission> = {
  "project-work": "project-dispatch",
  "project-review": "project-review",
  interviews: "interview-edit",
  community: "community",
  salary: "salary",
  support: "support-dispatch",
  site: "site-edit",
  assets: "assets",
  import: "import",
  access: "access",
  progress: "support-dispatch",
};
export const listStudioAudit = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    c = parse(
      z
        .object({
          module: z.enum([
            "project-work",
            "project-review",
            "interviews",
            "community",
            "salary",
            "support",
            "site",
            "assets",
            "import",
            "access",
            "progress",
          ]),
          orgId: studioId.optional(),
          action: z
            .string()
            .regex(/^[a-z-]{1,40}$/)
            .optional(),
          fromMs: z.number().int().nonnegative().optional(),
          toMs: z.number().int().positive().optional(),
          cursor: timeCursor.optional(),
        })
        .strict(),
      request.data,
    ),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const g = await requireManagement(
      tx,
      uid,
      modulePermissions[c.module]!,
      undefined,
      c.module === "interviews" ? c.orgId : undefined,
    );
    if (c.module === "access" && c.orgId)
      await requireManagement(tx, uid, "access", undefined, c.orgId);
    if (c.module === "access" && !c.orgId && !g.tracks.includes("*"))
      throw new HttpsError("permission-denied", "Choose an organization.");
    if (c.module === "interviews" && !c.orgId)
      throw new HttpsError("invalid-argument", "Choose an organization.");
    if (
      ["site", "community", "salary"].includes(c.module) &&
      !g.tracks.includes("*")
    )
      throw new HttpsError(
        "permission-denied",
        "Global audit access required.",
      );
    let q = db
      .collection("studioManagementAudit")
      .where("module", "==", c.module);
    if (c.module === "interviews") q = q.where("orgId", "==", c.orgId);
    else if (
      [
        "project-work",
        "project-review",
        "support",
        "progress",
        "assets",
      ].includes(c.module)
    )
      q = scopeQuery(q, g);
    if (c.module === "access")
      q = c.orgId
        ? q.where("orgs", "array-contains", c.orgId)
        : q.where("actorUid", "==", uid);
    if (c.module === "import") q = q.where("actorUid", "==", uid);
    if (c.action) q = q.where("action", "==", c.action);
    if (c.fromMs !== undefined) q = q.where("atMs", ">=", c.fromMs);
    if (c.toMs !== undefined) q = q.where("atMs", "<=", c.toMs);
    const binding = hash({ ...c, cursor: null });
    let query = q.orderBy("atMs").orderBy("__name__");
    if (c.cursor) {
      if (!/^[a-f0-9]{48}$/.test(c.cursor))
        throw new HttpsError("invalid-argument", "Invalid audit page.");
      const saved = await tx.get(db.doc(`studioPageCursors/${c.cursor}`));
      const value = saved.data();
      if (
        !value ||
        value.uid !== uid ||
        value.binding !== binding ||
        value.expiresAtMs <= Date.now()
      )
        throw new HttpsError("failed-precondition", "Reload this audit list.");
      query = query.startAfter(value.atMs, value.id);
    }
    const rows = await tx.get(query.limit(21)),
      page = rows.docs.slice(0, 20),
      last = page.at(-1);
    let cursor: string | null = null;
    if (rows.size > 20 && last) {
      cursor = randomBytes(24).toString("hex");
      tx.create(db.doc(`studioPageCursors/${cursor}`), {
        uid,
        binding,
        atMs: last.data().atMs,
        id: last.id,
        expiresAtMs: Date.now() + 3600000,
      });
    }
    return {
      items: page.map((d) => ({
        id: hash(d.id),
        module: c.module,
        action: d.data().action,
        resourceId: d.data().resourceId,
        revision: d.data().revision,
        atMs: d.data().atMs,
      })),
      cursor,
    };
  });
});
export const getStudioOperations = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request),
    db = getFirestore();
  return db.runTransaction(async (tx) => {
    const g = await requireManagement(tx, uid, "operations");
    const jobs = await tx.get(
      db.collection("studioImports").where("ownerUid", "==", uid).limit(21),
    );
    return {
      checkedAtMs: Date.now(),
      environment: studioLocal ? "emulator" : "configured",
      studio: studioLocal || process.env.STUDIO_ENABLED === "true",
      appCheck: studioLocal ? "local" : "enforced",
      provider: "not-verified",
      accessExpiresAtMs: g.expiresAtMs,
      importsComplete: jobs.size <= 20,
      imports: jobs.docs.slice(0, 20).map((d) => {
        const rows = d.data().rows as { status: string }[];
        return {
          id: d.id,
          total: rows.length,
          succeeded: rows.filter((r) => r.status === "succeeded").length,
          unknown: rows.filter((r) => r.status === "unknown").length,
        };
      }),
    };
  });
});
export const getStudioManagementOverview = onCall(
  studioOptions,
  async (request) => {
    const uid = studioIdentity(request),
      db = getFirestore();
    return db.runTransaction(async (tx) => {
      const g = await readManagement(tx, uid);
      if (!g)
        throw new HttpsError(
          "permission-denied",
          "Management access required.",
        );
      const queues: { key: string; count: number | null; source: string }[] =
        [];
      if (g.permissions.includes("project-dispatch")) {
        const s = await tx.get(
          scopeQuery(db.collection("studioProjectAttempts"), g)
            .where("status", "==", "submitted")
            .limit(101),
        );
        queues.push({
          key: "projects",
          count: s.size <= 100 ? s.size : null,
          source: "studioProjectAttempts",
        });
      }
      if (g.permissions.includes("support-dispatch")) {
        const s = await tx.get(
          scopeQuery(db.collection("studioSupportCases"), g)
            .where("status", "==", "open")
            .limit(101),
        );
        queues.push({
          key: "support",
          count: s.size <= 100 ? s.size : null,
          source: "studioSupportCases",
        });
      }
      return { checkedAtMs: Date.now(), queues, expiresAtMs: g.expiresAtMs };
    });
  },
);
