import { z } from "zod";
import { studioId } from "./studio-projects";
export const managementPermission = z.enum([
  "project-dispatch",
  "project-review",
  "interview-edit",
  "interview-review",
  "interview-release",
  "community",
  "salary",
  "support-dispatch",
  "support",
  "site-edit",
  "site-review",
  "site-publish",
  "assets",
  "import",
  "access",
  "operations",
  "growth-read",
  "learners-read",
  "feedback-manage",
]);
export const managementGrant = z
  .object({
    active: z.boolean(),
    permissions: z.array(managementPermission).min(1).max(19),
    tracks: z
      .array(studioId.or(z.literal("*")))
      .min(1)
      .max(10),
    orgs: z.array(studioId).max(10),
    expiresAtMs: z.number().int().positive(),
    revision: z.number().int().nonnegative(),
  })
  .strict();
export type ManagementGrant = z.infer<typeof managementGrant>;
export type ManagementPermission = z.infer<typeof managementPermission>;
export interface StudioCapabilities {
  editorial: {
    active: boolean;
    roles: ("editor" | "reviewer" | "publisher")[];
    tracks: string[];
    expiresAtMs: number;
  } | null;
  management: ManagementGrant | null;
  checkedAtMs: number;
}
export const revisionCommand = {
  requestId: z.string().uuid(),
  expectedRevision: z.number().int().nonnegative(),
};
export const supportInput = z
  .object({
    category: z.enum(["content", "progress", "technical"]),
    track: studioId,
    versionKey: z.string().regex(/^[a-zA-Z0-9-]{1,200}$/),
    message: z.string().trim().min(5).max(3000),
  })
  .strict();
export interface SupportCase {
  id: string;
  ownerUid: string;
  category: z.infer<typeof supportInput>["category"];
  track: string;
  versionKey: string;
  message: string;
  status: "open" | "closed";
  revision: number;
  atMs: number;
  changedAtMs: number;
  assigneeUid?: string;
  accessUntilMs?: number;
}
export interface SupportNote {
  id: string;
  body: string;
  internal: boolean;
  actorUid: string;
  atMs: number;
}
export const assetInput = z
  .object({
    id: studioId,
    scope: z.enum(["personal", "track", "org"]),
    scopeId: studioId,
    name: z.string().trim().min(1).max(120),
    mime: z.enum(["text/plain", "image/png", "application/pdf"]),
    rights: z.string().trim().min(1).max(1000),
    base64: z.string().max(2796204),
  })
  .strict();
export interface StudioAsset {
  id: string;
  ownerUid: string;
  scope: z.infer<typeof assetInput>["scope"];
  scopeId: string;
  name: string;
  mime: z.infer<typeof assetInput>["mime"];
  rights: string;
  size: number;
  hash: string;
  status: "staging" | "ready";
  atMs: number;
}
export interface StudioAuditEvent {
  id: string;
  module: string;
  action: string;
  revision: number;
  atMs: number;
  resourceId: string;
}
export function grantAllows(
  g: ManagementGrant | null,
  permission: ManagementPermission,
  track?: string,
  org?: string,
  now = Date.now(),
): boolean {
  return (
    !!g &&
    g.active &&
    g.expiresAtMs > now &&
    g.permissions.includes(permission) &&
    (!track || g.tracks.includes("*") || g.tracks.includes(track)) &&
    (!org || g.orgs.includes(org))
  );
}
export function canDelegate(
  actor: ManagementGrant,
  target: ManagementGrant,
): boolean {
  return (
    target.expiresAtMs <= actor.expiresAtMs &&
    target.permissions.every((p) => actor.permissions.includes(p)) &&
    target.tracks.every(
      (t) => actor.tracks.includes("*") || actor.tracks.includes(t),
    ) &&
    target.orgs.every((o) => actor.orgs.includes(o))
  );
}
