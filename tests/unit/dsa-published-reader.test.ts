import { createHash } from "node:crypto";
import { describe, it, expect } from "vitest";
import current from "../../content/original/dsa/public-index.generated.json";
import generated from "../../functions/src/execution/public-artifacts.generated.json";
import { bindingOf, parseDsaDraftIndex } from "../../packages/contracts/src/dsa-public";
import { parseDsaPublishedReaderResult, verifyDsaPublishedReaderResult,
  dsaPublishedReaderInputSchema } from "../../packages/contracts/src/dsa-published-reader";
import { createPublishedDsaReader } from "../../functions/src/execution/published-reader";
import { buildServerDsaPublicRegistry } from "../../functions/src/execution/public-registry";
const registry = buildServerDsaPublicRegistry(generated);
const digest = async (bytes: Uint8Array) => createHash("sha256").update(bytes).digest("hex");
const entry = parseDsaDraftIndex(current).entries[0]!, binding = bindingOf(entry);
const pairKey = `${binding.slug}--${binding.revision}`;
function fixture() {
  const publication = (locale: "en" | "vi") => ({ id: `reader-${locale}`, revision: 1,
    input: { format: "studio-dsa-bound-v1", kind: "challenge", track: "dsa", slug: binding.slug,
      locale, binding, title: entry.title[locale], difficulty: registry.registration.get(binding).difficulty,
      rights: "Independent owned content", outcome: "Solve the specified task", relatedIds: [] },
    publishedAtMs: locale === "en" ? 1000 : 2000, dependencies: [] });
  const pair = { format: "dsa-publication-pair-v1", binding,
    versions: { en: "reader-en--1", vi: "reader-vi--1" }, publishedAtMs: 2000 };
  const values = new Map<string, unknown>([
    [`publicDsaBindings/${binding.slug}`, { format: "dsa-publication-pointer-v1", slug: binding.slug,
      pairKey, binding, promotionRevision: 1, promotedAtMs: 2000 }],
    [`publicDsaBindings/${pairKey}`, pair],
    ["publicStudioVersions/reader-en--1", publication("en")],
    ["publicStudioVersions/reader-vi--1", publication("vi")],
  ]);
  const source = { async get(path: string) { return values.get(path); } };
  return { values, source, read: createPublishedDsaReader({ source, ...registry, digest }) };
}
describe("strict published DSA public reader; no execution/provider authority", () => {
  it("returns exact pair/locales and hashed actual artifact; locale timestamps may differ", async () => {
    const f = fixture(), result = await f.read({ slug: binding.slug });
    expect(result.state).toBe("PUBLISHED");
    expect(await verifyDsaPublishedReaderResult(result, digest)).toEqual(result);
    expect(await f.read({ slug: binding.slug, revision: binding.revision })).toEqual(result);
    expect(JSON.stringify(result)).not.toMatch(/qualification|providerId|suiteDigest|expectedValues/);
  });
  it("does not publish source-registered draft rows without the database publication", async () => {
    const f = fixture(); f.values.clear();
    expect((await f.read({ slug: binding.slug })).state).toBe("ABSENT");
    expect((await f.read({ slug: binding.slug, revision: binding.revision })).state).toBe("UNKNOWN_REVISION");
  });
  it("rejects dangling pointers and missing locale", async () => {
    const f = fixture(); f.values.delete(`publicDsaBindings/${pairKey}`);
    expect((await f.read({ slug: binding.slug })).state).toBe("INVALID");
    const g = fixture(); g.values.delete("publicStudioVersions/reader-vi--1");
    expect((await g.read({ slug: binding.slug })).state).toBe("INVALID");
  });
  it("does not expose dependency failure details or private raw errors", async () => {
    const read = createPublishedDsaReader({ ...registry, digest, source: { async get() { throw Error("private-secret-path"); } } });
    expect(await read({ slug: binding.slug })).toEqual({ schemaVersion: "dsa-published-reader-v1", state: "UNAVAILABLE" });
    const f = fixture(); const unavailable = createPublishedDsaReader({ ...registry, source: f.source, digest,
      artifacts: { async get() { throw Error("private-secret-path"); } } });
    expect((await unavailable({ slug: binding.slug })).state).toBe("UNAVAILABLE");
  });
  it("rejects actual-byte hash mismatch even when metadata looks valid", async () => {
    const f = fixture(), artifact = await registry.artifacts.get(binding) as Record<string, unknown>;
    const read = createPublishedDsaReader({ ...registry, source: f.source, digest,
      artifacts: { async get() { return { ...artifact, solution: { en: "tampered", vi: "tampered" } }; } } });
    expect((await read({ slug: binding.slug })).state).toBe("INVALID");
    const result = await f.read({ slug: binding.slug });
    if (result.state !== "PUBLISHED") throw Error("fixture");
    await expect(verifyDsaPublishedReaderResult({ ...result,
      publicArtifact: { ...result.publicArtifact, solution: { en: "tampered", vi: "tampered" } } }, digest)).rejects.toThrow();
  });
  it("rejects cross-locale/revision/extra-field envelopes and request selectors", async () => {
    const result = await fixture().read({ slug: binding.slug });
    if (result.state !== "PUBLISHED") throw Error("fixture");
    for (const raw of [{ ...result, expected: [] }, { ...result, vi: result.en },
      { ...result, pair: { ...result.pair, binding: { ...binding, revision: "dsa-001-v9" } } },
      { schemaVersion: "dsa-published-reader-v1", state: "ABSENT", publicArtifact: result.publicArtifact }])
      expect(() => parseDsaPublishedReaderResult(raw)).toThrow();
    for (const raw of [{ slug: "../private" }, { slug: binding.slug, path: "privateBank" },
      { slug: binding.slug, revision: "latest" }, { slug: binding.slug, source: "code" }]) {
      expect(dsaPublishedReaderInputSchema.safeParse(raw).success).toBe(false);
      expect((await fixture().read(raw)).state).toBe("INVALID");
    }
  });
  it("rejects altered or duplicate generated registry before serving any artifact", () => {
    const clone = structuredClone(generated);
    clone.artifacts[0]!.title.en = "Tampered";
    expect(() => buildServerDsaPublicRegistry(clone)).toThrow("PUBLIC_ARTIFACT_MISMATCH");
    expect(() => buildServerDsaPublicRegistry({ ...generated, artifacts: generated.artifacts.slice(1) })).toThrow();
    expect(() => buildServerDsaPublicRegistry({ ...generated, artifacts: [generated.artifacts[0], ...generated.artifacts.slice(0, -1)] })).toThrow();
  });
});
