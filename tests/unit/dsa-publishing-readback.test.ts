import { beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
const transport = vi.hoisted(() => ({ getDoc: vi.fn() }));
vi.mock("firebase/firestore/lite", () => ({
  doc: (_db: unknown, collection: string, id: string) => ({ collection, id }),
  getDoc: transport.getDoc,
}));
vi.mock("../../apps/web/src/firebase", () => ({ litePublicDb: {} }));
import { verifyEditorialPublicPair } from "../../apps/web/src/studio/dsa-publishing-readback";
import {
  validateEditorialManifest,
  type EditorialManifest,
} from "../../apps/web/src/studio/dsa-publishing-manifest";
let manifest: EditorialManifest;
const docValue = (value: unknown) => ({ data: () => value });
beforeEach(async () => {
  transport.getDoc.mockReset();
  manifest = await validateEditorialManifest(
    JSON.parse(
      readFileSync(
        "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
        "utf8",
      ),
    ),
  );
});
function fixtures() {
  const [en, viRecord] = manifest.records;
  const binding = en!.input.binding,
    pairKey = `${binding.slug}--${binding.revision}`;
  const pointer = {
    format: "dsa-publication-pointer-v1",
    slug: binding.slug,
    pairKey,
    binding,
    promotionRevision: 1,
    promotedAtMs: 1,
  };
  const pair = {
    format: "dsa-publication-pair-v1",
    binding,
    versions: { en: `${en!.id}--4`, vi: `${viRecord!.id}--4` },
    publishedAtMs: 1,
  };
  const publication = (record: typeof en) => ({
    id: record!.id,
    revision: 4,
    input: record!.input,
    publishedAtMs: 1,
    dependencies: [],
  });
  return { pointer, pair, en: publication(en), vi: publication(viRecord) };
}
describe("current pointer/fulllocale public readback", () => {
  it("rejects an external promotion counter beyond the sealed initial publication", async () => {
    const f = fixtures();
    transport.getDoc.mockResolvedValueOnce(
      docValue({ ...f.pointer, promotionRevision: 2 }),
    );
    await expect(
      verifyEditorialPublicPair(manifest, "contains-duplicate"),
    ).rejects.toThrow("PUBLIC_PROMOTION_CHANGED");
    expect(transport.getDoc).toHaveBeenCalledTimes(1);
  });
  it("verifies immutable versions, aliases and unchanged current pointer", async () => {
    const f = fixtures();
    for (const raw of [f.pointer, f.pair, f.en, f.en, f.vi, f.vi, f.pointer])
      transport.getDoc.mockResolvedValueOnce(docValue(raw));
    expect(
      (await verifyEditorialPublicPair(manifest, "contains-duplicate"))
        .promotionRevision,
    ).toBe(1);
    expect(transport.getDoc.mock.calls.map((c) => c[0].collection)).toEqual([
      "publicDsaBindings",
      "publicDsaBindings",
      "publicStudioVersions",
      "publicStudioContent",
      "publicStudioVersions",
      "publicStudioContent",
      "publicDsaBindings",
    ]);
  });
  it.each(["publicArtifactHash", "interface"])(
    "rejects same slug/revision pair with mismatched %s",
    async (field) => {
      const f = fixtures();
      const binding = {
        ...f.pair.binding,
        [field]: field === "interface" ? "js-semantics-v1" : "b".repeat(64),
      };
      transport.getDoc
        .mockResolvedValueOnce(docValue(f.pointer))
        .mockResolvedValueOnce(docValue({ ...f.pair, binding }));
      await expect(
        verifyEditorialPublicPair(manifest, "contains-duplicate"),
      ).rejects.toThrow("PUBLIC_PAIR_BINDING_MISMATCH");
      expect(transport.getDoc).toHaveBeenCalledTimes(2);
    },
  );
  it("rejects changed rights despite identical artifact binding", async () => {
    const f = fixtures();
    for (const raw of [
      f.pointer,
      f.pair,
      { ...f.en, input: { ...f.en.input, rights: "different" } },
      f.en,
    ])
      transport.getDoc.mockResolvedValueOnce(docValue(raw));
    await expect(
      verifyEditorialPublicPair(manifest, "contains-duplicate"),
    ).rejects.toThrow("PUBLIC_LOCALE_METADATA_MISMATCH");
  });
});
