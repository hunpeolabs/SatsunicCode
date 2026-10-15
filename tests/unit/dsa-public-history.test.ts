/** Public artifact/history tests only. No learner source, private kit or runtime is evaluated. */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import metadata from "../../content/reference/neetcode-catalog.json";
import originalIds from "../../content/original/dsa/ids.json";
import generatedCurrent from "../../content/original/dsa/public-index.generated.json";
import generatedArchive from "../../content/original/dsa/public-archive.generated.json";
import { currentPublicRevisions, historicalPublicRegistrations } from "../../content/original/dsa/public-revisions";
import {
  buildPublicIndex, buildPublicArchiveIndex, generateRegisteredPublicArchive,
  generateRegisteredPublicIndex, registeredPublicAlgorithmBatches, registeredPublicSemanticBatch,
  serializePublicArchiveArtifact, serializeRegisteredPublicArchive, serializeRegisteredPublicIndex,
  type PublicArchiveFile,
} from "../../content/original/dsa/generate-public-index";
import {
  PUBLIC_ARCHIVE_FORMAT, PUBLIC_ARTIFACT_HASH_FORMAT, artifactHashInput, bindingOf,
  assertDsaPublicRevisionUnion, canonicalPublicJson, parseDsaPublicArtifact, parseDsaPublicArchiveIndex,
  type DsaPublicArtifact, type DsaReaderBinding, type PublicDigest,
} from "../../content/original/dsa/public-index-contract";
import { createDsaPublicLoader } from "../../apps/web/src/features/workspace/dsa-public-loader";
import {
  createDsaPublicArchiveLoader, PUBLIC_ARCHIVE_LOADERS,
} from "../../apps/web/src/features/workspace/dsa-public-archive-loader";

const digest: PublicDigest = async bytes => createHash("sha256").update(bytes).digest("hex");
const binding = (artifact: DsaPublicArtifact): DsaReaderBinding => ({
  slug: artifact.slug, revision: artifact.revision, interface: artifact.interface,
  hashFormat: PUBLIC_ARTIFACT_HASH_FORMAT,
  publicArtifactHash: createHash("sha256").update(artifactHashInput(artifact), "utf8").digest("hex"),
});
function fileFor(artifact: DsaPublicArtifact): PublicArchiveFile {
  return { registration: { binding: binding(artifact), sourceFile: `archive/${artifact.revision}.json` },
    bytes: new TextEncoder().encode(serializePublicArchiveArtifact(artifact)) };
}
function historyFor(slug = "contains-duplicate", version = 2) {
  const all = [...registeredPublicAlgorithmBatches.flatMap(batch => batch.artifacts), ...registeredPublicSemanticBatch.artifacts];
  const before = all.map(parseDsaPublicArtifact).find(artifact => artifact.slug === slug)!;
  const after = { ...before, revision: before.revision.replace(/-v[1-9][0-9]*$/, `-v${version}`),
    statement: { ...before.statement, en: before.statement.en + " Revised public contract." } };
  const batches = registeredPublicAlgorithmBatches.map(batch => ({ ...batch, artifacts: batch.artifacts.map(raw =>
    parseDsaPublicArtifact(raw).slug === slug ? after : raw) }));
  const semantic = { ...registeredPublicSemanticBatch, artifacts: registeredPublicSemanticBatch.artifacts.map(raw =>
    parseDsaPublicArtifact(raw).slug === slug ? after : raw) };
  const selected = { ...currentPublicRevisions, [slug]: after.revision };
  const current = buildPublicIndex(batches, metadata, selected, semantic);
  const oldFile = fileFor(before), archive = buildPublicArchiveIndex([oldFile], current);
  return { before, after, batches, semantic, selected, current, oldFile, archive };
}

describe("Historical public bindings: exact revisions, no publication/runtime authority", () => {
  it("preserves current450, the approved11 editorial revisions and original identity anchors", async () => {
    expect(generateRegisteredPublicIndex()).toEqual(generatedCurrent);
    expect(serializeRegisteredPublicIndex()).toBe(readFileSync(new URL("../../content/original/dsa/public-index.generated.json", import.meta.url), "utf8"));
    expect(createHash("sha256").update(serializeRegisteredPublicIndex()).digest("hex"))
      .toBe("b456091793a10f8bee09677ab465d4620dd439d74baeaf653faedc4061e98812");
    // Approved editorial corrections retain v1 bytes and select v2 for exactly these families.
    const revisedSlugs = [
      "is-subsequence", "find-pivot-index", "as-far-from-land-as-possible",
      "number-of-closed-islands", "number-of-enclaves", "evaluate-division",
      "min-cost-to-connect-all-points", "swim-in-rising-water", "stone-game-iii",
      "cache-with-time-limit", "array-prototype-last",
    ] as const;
    expect(generatedCurrent.entries).toHaveLength(450);
    expect(generatedCurrent.entries.map(row => row.slug)).toEqual(metadata.map(row => row.slug));
    expect(currentPublicRevisions).toEqual({ ...originalIds,
      ...Object.fromEntries(revisedSlugs.map(slug => [slug, originalIds[slug].replace(/-v1$/, "-v2")])),
    });
    expect(historicalPublicRegistrations.map(row => row.binding.slug)).toEqual(revisedSlugs);
    expect(generatedArchive.entries).toHaveLength(11);
    const archiveBytes = new Map(historicalPublicRegistrations.map(registration => [
      registration.sourceFile,
      readFileSync(new URL(`../../content/original/dsa/${registration.sourceFile}`, import.meta.url)),
    ]));
    expect(generateRegisteredPublicArchive(archiveBytes)).toEqual(generatedArchive);
    expect(serializeRegisteredPublicArchive(archiveBytes)).toBe(canonicalPublicJson(generatedArchive) + "\n");
    expect(Object.keys(PUBLIC_ARCHIVE_LOADERS).sort())
      .toEqual(revisedSlugs.map(slug => `archive:${originalIds[slug]}`).sort());
    for (const registration of historicalPublicRegistrations) {
      const { slug, revision } = registration.binding;
      expect(revision).toBe(originalIds[slug as keyof typeof originalIds]);
      const row = parseDsaPublicArchiveIndex(generatedArchive).entries.find(entry => entry.slug === slug)!;
      expect(bindingOf(row)).toEqual(registration.binding);
      const loader = PUBLIC_ARCHIVE_LOADERS[row.chunk as keyof typeof PUBLIC_ARCHIVE_LOADERS]!;
      const artifact = parseDsaPublicArtifact(await loader());
      expect(binding(artifact)).toEqual(registration.binding);
      expect(serializePublicArchiveArtifact(artifact)).toBe(readFileSync(
        new URL(`../../content/original/dsa/${registration.sourceFile}`, import.meta.url), "utf8"));
    }
    // Reconstruct the original index from retained bindings: all439 other rows must stay exact.
    const originalIndex = { ...generatedCurrent, entries: generatedCurrent.entries.map(row => {
      const archived = generatedArchive.entries.find(entry => entry.slug === row.slug);
      return archived ? { ...row, revision: archived.revision, publicArtifactHash: archived.publicArtifactHash } : row;
    }) };
    expect(createHash("sha256").update(canonicalPublicJson(originalIndex) + "\n").digest("hex"))
      .toBe("26690755adcd482d98d935c97ef106c5fad5f4e3cdbb7d5317d68564fdbf8180");
  });
  it("retains v1 after a v2 current selector without changing the450 inventory", () => {
    const fixture = historyFor();
    expect(fixture.current.entries).toHaveLength(450);
    expect(fixture.current.entries.map(row => row.slug)).toEqual(metadata.map(row => row.slug));
    expect(fixture.current.entries.filter(row => row.interface === "json-solve-v1")).toHaveLength(420);
    expect(fixture.current.entries.filter(row => row.interface === "js-semantics-v1")).toHaveLength(30);
    expect(fixture.archive.entries.map(bindingOf)).toEqual([binding(fixture.before)]);
    expect(fixture.archive.entries[0]!.revision).toBe("dsa-001-v1");
    expect(fixture.current.entries.find(row => row.slug === fixture.before.slug)!.revision).toBe("dsa-001-v2");
    expect(originalIds["contains-duplicate"]).toBe("dsa-001-v1");
    expect(() => assertDsaPublicRevisionUnion(fixture.current, fixture.archive)).not.toThrow();
  });
  it("rejects a current selector that changes its stable family", () => {
    const fixture = historyFor();
    expect(() => buildPublicIndex(fixture.batches, metadata,
      { ...fixture.selected, "contains-duplicate": "dsa-999-v2" }, fixture.semantic)).toThrow();
  });
  it("requires original canonical bytes, literal filename, exact binding and no extra file inputs", () => {
    const fixture = historyFor(), file = fixture.oldFile;
    for (const changed of [
      { ...file, bytes: new TextEncoder().encode(JSON.stringify(fixture.before)) },
      { ...file, bytes: new TextEncoder().encode(serializePublicArchiveArtifact(fixture.before) + "\n") },
      { ...file, bytes: new Uint8Array([255]) },
      { ...file, bytes: new Uint8Array(262146) },
      { ...file, bytes: new TextEncoder().encode(serializePublicArchiveArtifact({ ...fixture.before, statement: { ...fixture.before.statement, vi: "Changed" } })) },
      { ...file, registration: { ...file.registration, sourceFile: "../private/expected.json" } },
      { ...file, registration: { ...file.registration, binding: { ...file.registration.binding, publicArtifactHash: "0".repeat(64) } } },
      { ...file, registration: Object.assign({}, file.registration, { hiddenExpected: "private" }) },
    ]) expect(() => buildPublicArchiveIndex([changed], fixture.current)).toThrow();
    expect(() => buildPublicArchiveIndex([file, file], fixture.current)).toThrow();
    expect(() => generateRegisteredPublicArchive(new Map([[file.registration.sourceFile, file.bytes]]))).toThrow();
  });
  it("rejects current/archive overlap, wrong family, unknown slug, private fields and malformed metadata", () => {
    const fixture = historyFor(), row = fixture.archive.entries[0]!;
    const archiveWith = (change: object) => ({ format: PUBLIC_ARCHIVE_FORMAT, entries: [{ ...row, ...change }] });
    expect(() => buildPublicArchiveIndex([fileFor(fixture.after)], fixture.current)).toThrow();
    for (const changed of [
      { revision: "dsa-999-v1", chunk: "archive:dsa-999-v1" },
      { slug: "unregistered-problem" },
      { interface: "js-semantics-v1", languages: ["javascript", "typescript"] },
    ]) expect(() => assertDsaPublicRevisionUnion(fixture.current, parseDsaPublicArchiveIndex(archiveWith(changed)))).toThrow();
    for (const changed of [{ chunk: "../../private" }, { languages: ["javascript"] },
      { hiddenSuite: [] }, { publicArtifactHash: "bad" }, { stage: "PUBLISHED" }])
      expect(() => parseDsaPublicArchiveIndex(archiveWith(changed))).toThrow();
    expect(() => parseDsaPublicArchiveIndex({ format: PUBLIC_ARCHIVE_FORMAT, entries: [row, row] })).toThrow();
  });
  it("accepts seven retained versions and blocks the ninth union version without pruning", () => {
    const fixture = historyFor("contains-duplicate", 8);
    const files = Array.from({ length: 7 }, (_, index) => fileFor({ ...fixture.before, revision: `dsa-001-v${index + 1}` }));
    const archive = buildPublicArchiveIndex(files, fixture.current);
    expect(archive.entries).toHaveLength(7);
    expect(() => buildPublicArchiveIndex([...files, fileFor({ ...fixture.before, revision: "dsa-001-v9" })], fixture.current)).toThrow();
    expect(archive.entries).toHaveLength(7);
    expect(() => parseDsaPublicArchiveIndex({ format: PUBLIC_ARCHIVE_FORMAT, entries: Array(3151).fill(archive.entries[0]) })).toThrow();
    expect(() => parseDsaPublicArchiveIndex({ format: PUBLIC_ARCHIVE_FORMAT, entries: [], padding: "x".repeat(4194304) })).toThrow();
    let deep: unknown = 0; for (let i = 0; i < 33; i++) deep = [deep];
    expect(() => parseDsaPublicArchiveIndex({ format: PUBLIC_ARCHIVE_FORMAT, entries: [], deep })).toThrow();
  });
  it("loads original v1 lazily after v2 and again with a fresh loader without selecting latest", async () => {
    const fixture = historyFor(), chunk = fixture.archive.entries[0]!.chunk;
    const readOld = vi.fn(async () => fixture.before), readCurrent = vi.fn(async () => [fixture.after]);
    const archived = createDsaPublicArchiveLoader(fixture.current, fixture.archive, { loaders: { [chunk]: readOld }, digest });
    const fallback = vi.fn(archived);
    const resolve = createDsaPublicLoader(fixture.current, { loaders: { "arrays-a": readCurrent }, loadArchivedArtifact: fallback, digest });
    expect(readOld).not.toHaveBeenCalled(); expect(readCurrent).not.toHaveBeenCalled();
    const result = await resolve(binding(fixture.before));
    expect(result).toMatchObject({ ok: true, binding: binding(fixture.before), artifact: fixture.before, stage: "DRAFT", publicationState: "UNPUBLISHED" });
    if (result.ok) expect(Object.isFrozen(result.artifact.starters)).toBe(true);
    expect(readCurrent).not.toHaveBeenCalled(); expect(readOld).toHaveBeenCalledTimes(1);
    expect(await createDsaPublicArchiveLoader(fixture.current, fixture.archive, { loaders: { [chunk]: async () => fixture.before }, digest })(binding(fixture.before)))
      .toMatchObject({ ok: true, artifact: { revision: fixture.before.revision } });
    expect(await resolve({ ...binding(fixture.before), revision: "dsa-001-v999" })).toEqual({ ok: false, error: "UNKNOWN_REVISION" });
  });
  it("does not archive-fallback for a current binding or artifact hash mismatch", async () => {
    const fixture = historyFor(), fallback = vi.fn(async () => ({ ok: false as const, error: "UNKNOWN_REVISION" as const }));
    const resolve = createDsaPublicLoader(fixture.current, { digest, loadArchivedArtifact: fallback,
      loaders: { "arrays-a": async () => [{ ...fixture.after, solution: { ...fixture.after.solution, en: "Changed" } }] } });
    expect(await resolve({ ...binding(fixture.after), publicArtifactHash: "0".repeat(64) })).toEqual({ ok: false, error: "BINDING_MISMATCH" });
    expect(await resolve(binding(fixture.after))).toEqual({ ok: false, error: "HASH_MISMATCH" });
    expect(fallback).not.toHaveBeenCalled();
  });
  it("rejects missing literal registrations and tampered old content, then retries failed imports", async () => {
    const fixture = historyFor(), chunk = fixture.archive.entries[0]!.chunk;
    expect(() => createDsaPublicArchiveLoader(fixture.current, fixture.archive, { loaders: {}, digest })).toThrow("INVALID_ARCHIVE_REGISTRATION");
    const load = vi.fn<() => Promise<unknown>>().mockRejectedValueOnce(Error("offline")).mockResolvedValue(fixture.before);
    const resolve = createDsaPublicArchiveLoader(fixture.current, fixture.archive, { loaders: { [chunk]: load }, digest });
    expect(await resolve(binding(fixture.before))).toEqual({ ok: false, error: "IMPORT_FAILED" });
    expect((await resolve(binding(fixture.before))).ok).toBe(true); expect(load).toHaveBeenCalledTimes(2);
    const wrong = createDsaPublicArchiveLoader(fixture.current, fixture.archive, { digest,
      loaders: { [chunk]: async () => ({ ...fixture.before, solution: { ...fixture.before.solution, en: "Changed" } }) } });
    expect(await wrong(binding(fixture.before))).toEqual({ ok: false, error: "HASH_MISMATCH" });
  });
  it("registers archived native content independently from the current30 bindings", async () => {
    const slug = metadata.find(row => row.topic === "JavaScript")!.slug, fixture = historyFor(slug);
    expect(fixture.current.entries.filter(row => row.interface === "js-semantics-v1")).toHaveLength(30);
    const resolve = createDsaPublicArchiveLoader(fixture.current, fixture.archive, { digest,
      loaders: { [fixture.archive.entries[0]!.chunk]: async () => fixture.before } });
    expect(await resolve(binding(fixture.before))).toMatchObject({ ok: true, artifact: { interface: "js-semantics-v1" } });
  });
  it("keeps concurrent retained revisions distinct and rejects a forged old hash before import", async () => {
    const fixture = historyFor("contains-duplicate", 3), older = fixture.before;
    const second = { ...older, revision: "dsa-001-v2", solution: { ...older.solution, en: "Second retained explanation." } };
    const archive = buildPublicArchiveIndex([fileFor(second), fileFor(older)], fixture.current);
    const firstLoad = vi.fn(async () => older), secondLoad = vi.fn(async () => second);
    const resolve = createDsaPublicArchiveLoader(fixture.current, archive, { digest,
      loaders: { "archive:dsa-001-v1": firstLoad, "archive:dsa-001-v2": secondLoad } });
    expect(await resolve({ ...binding(older), publicArtifactHash: "0".repeat(64) }))
      .toEqual({ ok: false, error: "BINDING_MISMATCH" });
    expect(firstLoad).not.toHaveBeenCalled(); expect(secondLoad).not.toHaveBeenCalled();
    const [a, b] = await Promise.all([resolve(binding(older)), resolve(binding(second))]);
    expect(a).toMatchObject({ ok: true, binding: binding(older), artifact: { revision: older.revision } });
    expect(b).toMatchObject({ ok: true, binding: binding(second), artifact: { revision: second.revision } });
    expect(firstLoad).toHaveBeenCalledTimes(1); expect(secondLoad).toHaveBeenCalledTimes(1);
  });
  it("keeps archive imports literal/public-only and excludes generated or request-derived paths from registration", () => {
    const main = readFileSync(new URL("../../apps/web/src/features/workspace/dsa-public-loader.ts", import.meta.url), "utf8");
    const archive = readFileSync(new URL("../../apps/web/src/features/workspace/dsa-public-archive-loader.ts", import.meta.url), "utf8");
    expect(main).toContain('import("./dsa-public-archive-loader")');
    expect(archive).not.toMatch(/content\/private|functions\/|generate-public-index|dsa\/authored/);
    expect(archive).not.toMatch(/import\s*\(\s*`/);
    expect(archive).not.toMatch(/import\s*\(\s*(?:binding|requested|chunk|url|path)/);
  });
});
