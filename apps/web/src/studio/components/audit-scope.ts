import type {
  ManagementGrant,
  ManagementPermission,
} from "../../../../../packages/domain/src/studio-management";
// Mirrors listStudioAudit policy. This only chooses UI reads; the server rechecks access.
const auditPermissions: Record<string, ManagementPermission> = {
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
export function auditModules(grant: ManagementGrant) {
  return Object.keys(auditPermissions).filter((module) => {
    if (
      !grant.active ||
      grant.expiresAtMs <= Date.now() ||
      !grant.permissions.includes(auditPermissions[module]!)
    )
      return false;
    if (["site", "community", "salary"].includes(module))
      return grant.tracks.includes("*");
    if (module === "interviews") return grant.orgs.length > 0;
    if (module === "access")
      return grant.tracks.includes("*") || grant.orgs.length > 0;
    return true;
  });
}
