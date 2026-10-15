import { createHash } from "node:crypto";
import { describe, expect, it, vi } from "vitest";
import generated from "../../content/original/dsa/public-index.generated.json";
import archive from "../../content/original/dsa/public-archive.generated.json";
import { arraysA } from "../../content/original/dsa/arrays-a";
import { javascript } from "../../content/original/js/public";
import {
  PUBLIC_INDEX_FORMAT, bindingOf, parseDsaDraftIndex, parseDsaPublicArchiveIndex,
  type DsaDraftIndexEntry, type PublicDigest,
} from "../../content/original/dsa/public-index-contract";
import {
  KNOWN_SEMANTIC_ARTIFACTS, PUBLIC_ALGORITHM_LOADERS, PUBLIC_SEMANTIC_LOADERS, createDsaPublicLoader,
  loadDsaPublicArtifact, publicAlgorithmChunkKeys,
} from "../../apps/web/src/features/workspace/dsa-public-loader";

const digest: PublicDigest = async bytes => createHash("sha256").update(bytes).digest("hex");
const row = parseDsaDraftIndex(generated).entries.find(e => e.slug === "contains-duplicate")!;
const binding = bindingOf(row);
const selected = arraysA.find(p => p.slug === row.slug)!;
const indexFor = (entry: DsaDraftIndexEntry) => ({ format: PUBLIC_INDEX_FORMAT, entries: [entry] });
const makeLoader = (load: () => Promise<unknown> = vi.fn(async (): Promise<unknown> => [selected])) => ({
  load,
  resolve: createDsaPublicLoader(indexFor(row), { loaders: { "arrays-a": load }, digest }),
});
describe("DSA literal public loader: inert draft data only", () => {
  it("loads every registered historical binding through the real lazy archive imports", async () => {
    const rows = parseDsaPublicArchiveIndex(archive).entries;
    expect(rows.length).toBeGreaterThan(0);
    for (const entry of rows) {
      expect(await loadDsaPublicArtifact(bindingOf(entry))).toMatchObject({
        ok: true, binding: bindingOf(entry), artifact: { revision: entry.revision, slug: entry.slug },
      });
      expect((await loadDsaPublicArtifact({ ...bindingOf(entry), publicArtifactHash: "0".repeat(64) })).ok).toBe(false);
    }
  });
  it("does not load content on construction and calls only the selected known chunk", async () => {
    const other = vi.fn(async () => []), load = vi.fn(async () => [selected]);
    const resolve = createDsaPublicLoader(generated, { loaders: { "arrays-a": load, "graphs-a": other }, digest });
    expect(load).not.toHaveBeenCalled(); expect(other).not.toHaveBeenCalled();
    const value = await resolve(binding);
    expect(value.ok).toBe(true);
    if (value.ok) {
      expect(value.binding).toEqual(binding);
      expect(value.stage).toBe("DRAFT"); expect(value.publicationState).toBe("UNPUBLISHED");
      expect(value.artifact).toEqual(selected);
      expect(Object.isFrozen(value.artifact)).toBe(true);
      expect(Object.isFrozen(value.artifact.starters)).toBe(true);
    }
    expect(load).toHaveBeenCalledTimes(1); expect(other).not.toHaveBeenCalled();
    expect(await resolve(binding)).toEqual(value);
    expect(load).toHaveBeenCalledTimes(1);
  });
  it("verifies the default literal imports against the generated hash", async () => {
    expect(Object.keys(PUBLIC_ALGORITHM_LOADERS)).toEqual(publicAlgorithmChunkKeys);
    expect(Object.keys(PUBLIC_SEMANTIC_LOADERS)).toEqual(["js-semantics"]);
    expect(KNOWN_SEMANTIC_ARTIFACTS).toEqual(parseDsaDraftIndex(generated).entries
      .filter(e => e.interface === "js-semantics-v1").map(bindingOf));
    expect(KNOWN_SEMANTIC_ARTIFACTS).toHaveLength(30);
    expect(await loadDsaPublicArtifact(binding)).toMatchObject({ ok: true, stage: "DRAFT", publicationState: "UNPUBLISHED" });
  });
  it("rejects explicit unknown versions, forged fields and mismatched interfaces before loading", async () => {
    const { load, resolve } = makeLoader();
    for (const bad of [
      { ...binding, revision: "dsa-001-v999" },
      { ...binding, interface: "js-semantics-v1" },
      { ...binding, publicArtifactHash: "0".repeat(64) },
      { ...binding, slug: "../../private/dsa/authored" },
      { ...binding, chunk: "arrays-a" },
      { ...binding, revision: undefined },
    ]) expect((await resolve(bad)).ok).toBe(false);
    expect(await resolve({ ...binding, revision: "dsa-001-v999" })).toEqual({ ok: false, error: "UNKNOWN_REVISION" });
    expect(load).not.toHaveBeenCalled();
  });
  it("rejects changed content or starter even when slug/revision/interface remain unchanged", async () => {
    for (const raw of [
      { ...selected, statement: { ...selected.statement, en: selected.statement.en + " Changed." } },
      { ...selected, starters: { ...selected.starters, javascript: selected.starters.javascript + "\n// changed" } },
      { ...selected, examples: selected.examples.map((e, i) => i ? e : { ...e, output: !e.output }) },
    ]) {
      const { resolve } = makeLoader(vi.fn(async () => [raw]));
      expect(await resolve(binding)).toEqual({ ok: false, error: "HASH_MISMATCH" });
    }
  });
  it("rejects malformed, duplicate, wrong-export and private-field batches", async () => {
    for (const raw of [[], { arraysA: [selected] }, [selected, selected],
      [{ ...selected, hiddenSuite: [] }], [{ ...selected, interface: "js-semantics-v1" }]]) {
      const { resolve } = makeLoader(vi.fn(async () => raw));
      expect(await resolve(binding)).toEqual({ ok: false, error: "INVALID_BATCH" });
    }
    const { resolve } = makeLoader(vi.fn(async () => [{ ...selected, revision: "dsa-001-v2" }]));
    expect(await resolve(binding)).toEqual({ ok: false, error: "ARTIFACT_MISMATCH" });
  });
  it("fails closed when hashing is unavailable rather than accepting identity alone", async () => {
    const resolve = createDsaPublicLoader(indexFor(row), {
      loaders: { "arrays-a": async () => [selected] },
      digest: async () => { throw new Error("No cryptographic verifier"); },
    });
    expect(await resolve(binding)).toEqual({ ok: false, error: "HASH_VERIFICATION_UNAVAILABLE" });
  });
  it("clears its rejected promise and retries the registered source loader", async () => {
    const load = vi.fn<() => Promise<unknown>>().mockRejectedValueOnce(new Error("Chunk offline")).mockResolvedValue([selected]);
    const { resolve } = makeLoader(load);
    expect(await resolve(binding)).toEqual({ ok: false, error: "IMPORT_FAILED" });
    expect((await resolve(binding)).ok).toBe(true);
    expect(load).toHaveBeenCalledTimes(2);
  });
  it("shares an in-flight batch without swapping requested identity", async () => {
    let release!: (value: unknown) => void;
    const load = vi.fn(() => new Promise<unknown>(resolve => { release = resolve; }));
    const { resolve } = makeLoader(load);
    const first = resolve(binding), second = resolve(binding);
    release([selected]);
    expect((await first).ok).toBe(true); expect((await second).ok).toBe(true);
    expect(load).toHaveBeenCalledTimes(1);
  });
  it("models semantic identity distinctly but rejects every unregistered native load", async () => {
    // Even a real generated native row requires explicit trusted registration in a custom loader.
    const native = parseDsaDraftIndex(generated).entries.find(e => e.interface === "js-semantics-v1")!;
    const load = vi.fn(async () => []);
    const resolve = createDsaPublicLoader(indexFor(native), { loaders: { "js-semantics": load }, digest });
    expect(await resolve(bindingOf(native))).toEqual({ ok: false, error: "UNREGISTERED_ARTIFACT" });
    expect(load).not.toHaveBeenCalled();
    expect(() => createDsaPublicLoader(indexFor(row), {
      loaders: {}, knownSemanticArtifacts: [binding], digest,
    })).toThrow("INVALID_SEMANTIC_REGISTRATION");
  });
  it("keeps native construction lazy and imports only its selected literal chunk", async () => {
    const rows = parseDsaDraftIndex(generated).entries.filter(e => e.interface === "js-semantics-v1");
    const native = rows[0]!, load = vi.fn(async () => javascript), other = vi.fn(async () => arraysA);
    const resolve = createDsaPublicLoader(generated, { loaders: { "js-semantics": load, "arrays-a": other },
      knownSemanticArtifacts: rows.map(bindingOf), digest });
    expect(load).not.toHaveBeenCalled(); expect(other).not.toHaveBeenCalled();
    const result = await resolve(bindingOf(native));
    expect(result).toMatchObject({ ok: true, stage: "DRAFT", publicationState: "UNPUBLISHED" });
    if (result.ok) {
      expect(result.artifact).toEqual(javascript.find(p => p.slug === native.slug));
      expect(result.artifact.gradingAvailable).toBe(false);
      expect(Object.isFrozen(result.artifact)).toBe(true);
    }
    expect(load).toHaveBeenCalledTimes(1); expect(other).not.toHaveBeenCalled();
    expect(await loadDsaPublicArtifact(bindingOf(native))).toMatchObject({ ok: true, stage: "DRAFT", publicationState: "UNPUBLISHED" });
  });
  it("binds all native display/entrypoint/resource/harness data into the full artifact hash", async () => {
    const native = parseDsaDraftIndex(generated).entries.find(e => e.interface === "js-semantics-v1")!;
    const selectedNative = javascript.find(p => p.slug === native.slug)!;
    const base = selectedNative;
    for (const changed of [
      { ...base, statement: { ...base.statement, vi: base.statement.vi + " Thay đổi." } },
      { ...base, starters: { ...base.starters, typescript: base.starters.typescript + "\n// changed" } },
      { ...base, examples: base.examples.map((e, i) => i ? e : { ...e, calls: { ...e.calls, en: e.calls.en + " changed" } }) },
      { ...base, entrypoint: { ...base.entrypoint, signature: base.entrypoint.signature + " changed" } },
      { ...base, resources: { ...base.resources, actions: base.resources.actions - 1 } },
      { ...base, harness: { ...base.harness, revision: "different-author-v1" } },
    ]) {
      const resolve = createDsaPublicLoader(indexFor(native), { loaders: { "js-semantics": async () => [changed] },
        knownSemanticArtifacts: [bindingOf(native)], digest });
      expect(await resolve(bindingOf(native))).toEqual({ ok: false, error: "HASH_MISMATCH" });
    }
  });
  it("retains two native requested identities across one in-flight batch and retries failed imports", async () => {
    const rows = parseDsaDraftIndex(generated).entries.filter(e => e.interface === "js-semantics-v1"), a = rows[0]!, b = rows[1]!;
    let release!: (value: unknown) => void;
    const load = vi.fn(() => new Promise<unknown>(resolve => { release = resolve; }));
    const resolve = createDsaPublicLoader(generated, { loaders: { "js-semantics": load },
      knownSemanticArtifacts: rows.map(bindingOf), digest });
    const first = resolve(bindingOf(a)), second = resolve(bindingOf(b));
    release(javascript);
    expect(await first).toMatchObject({ ok: true, binding: bindingOf(a), artifact: { slug: a.slug } });
    expect(await second).toMatchObject({ ok: true, binding: bindingOf(b), artifact: { slug: b.slug } });
    expect(load).toHaveBeenCalledTimes(1);
    const flaky = vi.fn<() => Promise<unknown>>().mockRejectedValueOnce(Error("offline")).mockResolvedValue(javascript);
    const retry = createDsaPublicLoader(generated, { loaders: { "js-semantics": flaky }, knownSemanticArtifacts: rows.map(bindingOf), digest });
    expect(await retry(bindingOf(a))).toEqual({ ok: false, error: "IMPORT_FAILED" });
    expect((await retry(bindingOf(a))).ok).toBe(true); expect(flaky).toHaveBeenCalledTimes(2);
  });
  it("rejects malformed native exports, interfaces, languages and private data", async () => {
    const native = parseDsaDraftIndex(generated).entries.find(e => e.interface === "js-semantics-v1")!;
    const base = javascript.find(p => p.slug === native.slug)!;
    for (const batch of [{ javascript }, [base, base], [selected],
      [{ ...base, starters: { python: "bad", java: "bad" } }],
      [{ ...base, oracle: "private" }], [{ ...base, gradingAvailable: true }]]) {
      const resolve = createDsaPublicLoader(indexFor(native), { loaders: { "js-semantics": async () => batch },
        knownSemanticArtifacts: [bindingOf(native)], digest });
      expect(await resolve(bindingOf(native))).toEqual({ ok: false, error: "INVALID_BATCH" });
    }
    expect(() => createDsaPublicLoader(indexFor(native), { loaders: {},
      knownSemanticArtifacts: [{ ...bindingOf(native), publicArtifactHash: "0".repeat(64) }], digest }))
      .toThrow("INVALID_SEMANTIC_REGISTRATION");
  });

});
