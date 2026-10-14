import { getAuth } from "firebase-admin/auth";
import { z } from "zod";
import { studioId } from "../../packages/domain/src/studio-projects";
import {
  managementGrant,
  grantAllows,
} from "../../packages/domain/src/studio-management";
import { parse, requireManagement, pageQuery } from "./studio-core";
import { onCall, HttpsError } from "firebase-functions/https";
import { getFirestore } from "firebase-admin/firestore";
import { studioGrant } from "../../packages/domain/src/studio";
import { studioOptions, studioIdentity, readManagement } from "./studio-core";
export const getStudioCapabilities = onCall(studioOptions, async (request) => {
  const uid = studioIdentity(request);
  return getFirestore().runTransaction(async (tx) => {
    const [e, management] = await Promise.all([
      tx.get(getFirestore().doc(`studioAccess/${uid}`)),
      readManagement(tx, uid),
    ]);
    const parsed = studioGrant.safeParse(e.data());
    const editorial =
      parsed.success &&
      parsed.data.active &&
      parsed.data.expiresAtMs > Date.now()
        ? parsed.data
        : null;
    if (!editorial && !management)
      throw new HttpsError("permission-denied", "Studio access required.");
    const organizations: { id: string; name: string | null }[] = [];
    for (const id of management?.orgs ?? []) {
      const member = await tx.get(
        getFirestore().doc(`organizations/${id}/members/${uid}`),
      );
      if (
        member.data()?.active !== true ||
        Number(member.data()?.expiresAtMs ?? 0) <= Date.now()
      )
        continue;
      const organization = await tx.get(
        getFirestore().doc(`organizations/${id}`),
      );
      const label =
        organization.data()?.displayName ?? organization.data()?.name;
      organizations.push({
        id,
        name: typeof label === "string" ? label.slice(0, 160) : null,
      });
    }
    return { editorial, management, organizations, checkedAtMs: Date.now() };
  });
});

export const listAssignableStudioStaff = onCall(
  studioOptions,
  async (request) => {
    const uid = studioIdentity(request),
      c = parse(
        z
          .object({
            kind: z.enum(["project", "support"]),
            track: studioId,
            resourceId: studioId.optional(),
            cursor: studioId.optional(),
          })
          .strict(),
        request.data,
      ),
      db = getFirestore();
    const data = await db.runTransaction(async (tx) => {
      const grant = await requireManagement(
        tx,
        uid,
        c.kind === "project" ? "project-dispatch" : "support-dispatch",
        c.track,
      );
      let excludeUid: string | undefined;
      if (c.resourceId) {
        const resource = await tx.get(
          db.doc(
            `${c.kind === "project" ? "studioProjectAttempts" : "studioSupportCases"}/${c.resourceId}`,
          ),
        );
        if (!resource.exists || resource.data()?.track !== c.track)
          throw new HttpsError(
            "permission-denied",
            "Resource access required.",
          );
        excludeUid = resource.data()?.ownerUid;
      }
      const rows = await tx.get(
        pageQuery(
          db
            .collection("studioManagementAccess")
            .where(
              "permissions",
              "array-contains",
              c.kind === "project" ? "project-review" : "support",
            ),
          c.cursor,
        ),
      );
      return {
        grant,
        rows: rows.docs
          .slice(0, 20)
          .filter((d) => {
            const p = managementGrant.safeParse(d.data());
            return (
              d.id !== excludeUid &&
              p.success &&
              grantAllows(
                p.data,
                c.kind === "project" ? "project-review" : "support",
                c.track,
              )
            );
          })
          .map((d) => ({
            uid: d.id,
            expiresAtMs: Number(d.data().expiresAtMs),
          })),
        cursor: rows.size > 20 ? rows.docs[19]!.id : null,
      };
    });
    const users = data.rows.length
      ? (await getAuth().getUsers(data.rows.map((r) => ({ uid: r.uid })))).users
      : [];
    await db.runTransaction(async (tx) => {
      await requireManagement(
        tx,
        uid,
        c.kind === "project" ? "project-dispatch" : "support-dispatch",
        c.track,
      );
    });
    return {
      items: users.map((u) => ({
        uid: u.uid,
        name: u.displayName ?? u.email ?? "Staff",
        expiresAtMs: Math.min(
          data.grant.expiresAtMs,
          data.rows.find((r) => r.uid === u.uid)!.expiresAtMs,
        ),
      })),
      cursor: data.cursor,
    };
  },
);
