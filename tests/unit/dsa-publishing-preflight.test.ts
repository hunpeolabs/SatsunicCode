import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
// Test-only source pin composition; production allowlist remains independently CI-owned.
vi.mock("../../apps/web/src/studio/dsa-publishing-preflight-pins", () => ({
  EDITORIAL_PREFLIGHT_SHA256: [
    "0a32c682346b871e3b9d9fcaa535c75dc521e45a6ecd4e261d09d82296569ae7",
  ],
}));
import {
  importEditorialPreflight,
  assertEditorialPreflight,
} from "../../apps/web/src/studio/dsa-publishing-preflight";
import {
  validateEditorialManifest,
  sha256,
} from "../../apps/web/src/studio/dsa-publishing-manifest";
import {
  parseDsaMetadata,
  studioDsaCommand,
} from "../../packages/domain/src/studio-dsa";
import { studioDsaDigest } from "../../functions/src/studio-dsa";
const raw = readFileSync(
  "docs/evidence/first-production-release/editorial-operator-preflight.json",
);
const candidate = JSON.parse(
  readFileSync(
    "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
    "utf8",
  ),
);
describe("trusted operator preflight admission, no network or writes", () => {
  it("admits exact reviewedpacket with3600rawhash/actor checks and backendfingerprint parity", async () => {
    const m = await validateEditorialManifest(candidate);
    const p = await importEditorialPreflight(
      new File([raw], "packet.json"),
      m,
      "satsuniccode",
    );
    const action = m.actions[0]!;
    await expect(
      assertEditorialPreflight(
        p,
        "satsuniccode",
        m.actorMapping[0]!.uidSha256,
        action.command,
      ),
    ).resolves.toBeUndefined();
    const normalized = parseDsaMetadata(studioDsaCommand, action.command);
    expect(await sha256(JSON.stringify(normalized))).toBe(
      studioDsaDigest(normalized),
    );
    // The operator packet hashes original manifest commands, not the backend normalized receipt.
    expect(m.rawCommandHashes.get(action.command.requestId)).not.toBe(
      await sha256(JSON.stringify(normalized)),
    );
  });
  it("denies edited packet, foreignproject and role switching", async () => {
    const m = await validateEditorialManifest(candidate);
    await expect(
      importEditorialPreflight(
        new File([`${raw.toString()} `], "edited.json"),
        m,
        "satsuniccode",
      ),
    ).rejects.toThrow("PREFLIGHT_NOT_PINNED");
    await expect(
      importEditorialPreflight(new File([raw], "packet.json"), m, "other"),
    ).rejects.toThrow("PREFLIGHT_CONTEXT_MISMATCH");
    const p = await importEditorialPreflight(
      new File([raw], "packet.json"),
      m,
      "satsuniccode",
    );
    await expect(
      assertEditorialPreflight(
        p,
        "satsuniccode",
        m.actorMapping[1]!.uidSha256,
        m.actions[0]!.command,
      ),
    ).rejects.toThrow("VERIFIED_PREFLIGHT_REQUIRED");
  });
  it("denies self-declared object even with copied trusted fields", async () => {
    const m = await validateEditorialManifest(candidate);
    const p = await importEditorialPreflight(
      new File([raw], "packet.json"),
      m,
      "satsuniccode",
    );
    await expect(
      assertEditorialPreflight(
        { ...p },
        "satsuniccode",
        m.actorMapping[0]!.uidSha256,
        m.actions[0]!.command,
      ),
    ).rejects.toThrow("VERIFIED_PREFLIGHT_REQUIRED");
  });
});
