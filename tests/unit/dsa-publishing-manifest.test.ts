import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  EDITORIAL_MANIFEST_SHA,
  sha256,
  validateEditorialManifest,
} from "../../apps/web/src/studio/dsa-publishing-manifest";
const bytes = readFileSync(
  "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
);
const candidate = () => JSON.parse(bytes.toString());
describe("sealed bound editorial manifest", () => {
  it("admits exactly900 records/450pairs/3600commands with pinned bytes", async () => {
    expect(await sha256(bytes)).toBe(EDITORIAL_MANIFEST_SHA);
    const manifest = await validateEditorialManifest(candidate());
    expect(manifest.records).toHaveLength(900);
    expect(manifest.actions).toHaveLength(3600);
  });
  it("rejects duplicate UUIDs", async () => {
    const m = candidate();
    m.actions[1].command.requestId = m.actions[0].command.requestId;
    await expect(validateEditorialManifest(m)).rejects.toThrow(
      "MANIFEST_DUPLICATES",
    );
  });
  it("rejects edited rights even with original artifact binding", async () => {
    const m = candidate();
    m.records[0].input.rights = "changed";
    await expect(validateEditorialManifest(m)).rejects.toThrow(
      "MANIFEST_INPUT_HASH",
    );
  });
  it("rejects actor impersonation and changed promotion CAS", async () => {
    const m = candidate();
    m.actions[3].actorRole = "author-editor";
    await expect(validateEditorialManifest(m)).rejects.toThrow(
      "MANIFEST_ACTION_ORDER",
    );
    m.actions[3].actorRole = "independent-reviewer-publisher";
    m.actions[3].command.expectedPromotionRevision = 1;
    await expect(validateEditorialManifest(m)).rejects.toThrow(
      "MANIFEST_PROMOTION_BASE",
    );
  });
  it("hashes exact case-sensitive UTF8 UID", async () => {
    expect(await sha256("Owner")).not.toBe(await sha256("owner"));
    expect(await sha256("Owner")).not.toBe(
      await sha256(JSON.stringify("Owner")),
    );
  });
});
