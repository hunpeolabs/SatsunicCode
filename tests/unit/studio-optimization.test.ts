import { describe, it, expect } from "vitest";
import { auditModules } from "../../apps/web/src/studio/components/audit-scope";
import { publicationLocale } from "../../apps/web/src/studio/components/publication-locale";
import type { ManagementGrant } from "../../packages/domain/src/studio-management";
const grant = (
  permissions: ManagementGrant["permissions"],
  tracks = ["*"],
  orgs: string[] = [],
): ManagementGrant => ({
  active: true,
  permissions,
  tracks,
  orgs,
  revision: 1,
  expiresAtMs: Date.now() + 60000,
});
describe("publication links and audit scope", () => {
  it("honors valid link language over the interface preference", () => {
    expect(publicationLocale("vi", "en")).toBe("vi");
    expect(publicationLocale("en", "vi")).toBe("en");
    expect(publicationLocale(null, "en")).toBe("en");
    expect(publicationLocale("invalid", "vi")).toBe("vi");
  });
  it("does not request audit for reviewer-only or operations-only grants", () => {
    expect(
      auditModules(
        grant(["site-review", "interview-review", "support", "operations"]),
      ),
    ).toEqual([]);
  });
  it("matches module-specific permissions and global scope", () => {
    expect(
      auditModules(
        grant(["site-edit", "salary", "community", "project-review"], ["dsa"]),
      ),
    ).toEqual(["project-review"]);
    expect(auditModules(grant(["site-edit", "salary", "community"]))).toEqual([
      "community",
      "salary",
      "site",
    ]);
  });
  it("requires organization scope when appropriate", () => {
    expect(auditModules(grant(["access", "interview-edit"], ["dsa"]))).toEqual(
      [],
    );
    expect(
      auditModules(grant(["access", "interview-edit"], ["dsa"], ["org-a"])),
    ).toEqual(["interviews", "access"]);
    expect(auditModules(grant(["access"]))).toEqual(["access"]);
  });
  it("hides inactive and expired grants", () => {
    expect(auditModules({ ...grant(["assets"]), active: false })).toEqual([]);
    expect(
      auditModules({ ...grant(["assets"]), expiresAtMs: Date.now() - 1 }),
    ).toEqual([]);
  });
});
