import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import metadata from "../../content/reference/neetcode-catalog.json";
import { currentPublicRevisions as stableIds } from "../../content/original/dsa/public-revisions";
import generated from "../../content/original/dsa/public-index.generated.json";
import { authoredProblems } from "../../content/original/dsa/authored";
import { javascript } from "../../content/original/js/public";
import { SEMANTIC_CLOCK_REVISION } from "../../content/original/js/schema";
import {
  buildPublicIndex, generateRegisteredPublicIndex, registeredPublicAlgorithmBatches,
  serializeRegisteredPublicIndex, registeredPublicSemanticBatch,
} from "../../content/original/dsa/generate-public-index";
import {
  ALGORITHM_CHUNKS, ALGORITHM_LANGUAGES, SEMANTIC_LANGUAGES, PUBLIC_ARTIFACT_HASH_FORMAT,
  artifactHashInput, canonicalPublicJson, parseDsaDraftIndex, parseDsaPublicArtifact,
} from "../../content/original/dsa/public-index-contract";

import * as neutralPublicContract from "../../packages/contracts/src/dsa-public";
import * as compatiblePublicContract from "../../content/original/dsa/public-index-contract";

const clone = <T>(value: T): T => structuredClone(value);
describe("DSA public draft index, no learner execution or publication", () => {
  it("regenerates actual public source deterministically and retains exact420/30 partition", () => {
    const actual = generateRegisteredPublicIndex();
    expect(actual).toEqual(generated);
    expect(serializeRegisteredPublicIndex()).toBe(serializeRegisteredPublicIndex());
    expect(actual.entries.map(e => e.slug)).toEqual(metadata.map(p => p.slug));
    expect(actual.entries).toHaveLength(450);
    expect(actual.entries.filter(e => e.interface === "json-solve-v1")).toHaveLength(420);
    expect(actual.entries.filter(e => e.interface === "js-semantics-v1")).toHaveLength(30);
    expect(authoredProblems).toHaveLength(420);
    expect(metadata.filter(p => p.topic === "JavaScript")).toHaveLength(30);
    expect(new Set(actual.entries.map(e => e.revision)).size).toBe(450);
    for (const entry of actual.entries) {
      expect(entry.revision).toBe(stableIds[entry.slug as keyof typeof stableIds]);
      const native = metadata.find(p => p.slug === entry.slug)!.topic === "JavaScript";
      expect(entry.interface).toBe(native ? "js-semantics-v1" : "json-solve-v1");
      expect(entry.languages).toEqual(native ? SEMANTIC_LANGUAGES : ALGORITHM_LANGUAGES);
      if (native) expect(entry.chunk).toBe("js-semantics");
      expect(entry.stage).toBe("DRAFT");
      expect(entry.publicationState).toBe("UNPUBLISHED");
      expect(Object.keys(entry).sort()).toEqual([
        "slug", "revision", "interface", "hashFormat", "publicArtifactHash", "title",
        "languages", "chunk", "stage", "publicationState",
      ].sort());
    }
  });
  it("derives each hash from its actual complete public artifact and its batch ownership", () => {
    const rows = generateRegisteredPublicIndex().entries;
    expect(registeredPublicAlgorithmBatches.map(b => b.chunk)).toEqual(ALGORITHM_CHUNKS);
    for (const batch of [...registeredPublicAlgorithmBatches, registeredPublicSemanticBatch]) for (const raw of batch.artifacts) {
      const artifact = parseDsaPublicArtifact(raw), row = rows.find(e => e.slug === artifact.slug)!;
      expect(row.chunk).toBe(batch.chunk);
      expect(row.publicArtifactHash).toBe(createHash("sha256").update(artifactHashInput(artifact), "utf8").digest("hex"));
      expect(row.hashFormat).toBe(PUBLIC_ARTIFACT_HASH_FORMAT);
    }
    expect(Object.isFrozen(parseDsaDraftIndex(generated).entries)).toBe(true);
  });
  it("rejects duplicate or missing source identities and inconsistent stable metadata", () => {
    const batches = registeredPublicAlgorithmBatches.map(b => ({ chunk: b.chunk, artifacts: [...b.artifacts] }));
    batches[0]!.artifacts[1] = batches[0]!.artifacts[0]!;
    expect(() => buildPublicIndex(batches, metadata, stableIds, registeredPublicSemanticBatch)).toThrow();
    expect(() => buildPublicIndex(registeredPublicAlgorithmBatches.slice(1), metadata, stableIds, registeredPublicSemanticBatch)).toThrow();
    const ids = { ...stableIds, "contains-duplicate": "dsa-999-v1" };
    expect(() => buildPublicIndex(registeredPublicAlgorithmBatches, metadata, ids, registeredPublicSemanticBatch)).toThrow();
    const wrongTitle = metadata.map(p => p.slug === "contains-duplicate" ? { ...p, title: "Different contract" } : p);
    expect(() => buildPublicIndex(registeredPublicAlgorithmBatches, wrongTitle, stableIds, registeredPublicSemanticBatch)).toThrow();
  });
  it("pins native membership, interface, language and reviewed harness/clock/resource descriptors", () => {
    const first = javascript[0]!, sleep = javascript.find(p => p.slug === "sleep")!;
    for (const artifacts of [javascript.slice(1), [...javascript, first],
      javascript.map((p, i) => i === 1 ? first : p),
      javascript.map(p => p.slug === "sleep" ? { ...sleep, harness: { ...sleep.harness, clockRevision: "wrong-clock-v1" } } : p),
      ...[
        { ...first, harness: { ...first.harness, id: "counter" } },
        { ...first, harness: { ...first.harness, revision: "wrong-harness-v1" } },
        { ...first, harness: { ...first.harness, clockRevision: SEMANTIC_CLOCK_REVISION } },
        { ...first, resources: { ...first.resources, actions: first.resources.actions - 1 } },
        { ...first, starters: { ...first.starters, python: "not supported" } },
        { ...first, revision: "dsa-999-v1" },
        { ...first, interface: "json-solve-v1" },
      ].map(changed => javascript.map((p, i) => i ? p : changed)),
    ]) expect(() => buildPublicIndex(registeredPublicAlgorithmBatches, metadata, stableIds,
      { chunk: "js-semantics", artifacts })).toThrow();
    const algorithmBatches = registeredPublicAlgorithmBatches.map((b, i) => ({ ...b,
      artifacts: i ? b.artifacts : [first, ...b.artifacts.slice(1)] }));
    expect(() => buildPublicIndex(algorithmBatches, metadata, stableIds, registeredPublicSemanticBatch)).toThrow();
    const privateRegistry = readFileSync(new URL("../../content/private/dsa/authored.ts", import.meta.url), "utf8");
    expect(privateRegistry).not.toMatch(/javascriptKits|private\/js|js\/private/);
  });
  it("rejects promotion, hidden data, unknown chunks, malformed hashes and wrong language sets", () => {
    for (const change of [
      { stage: "PUBLISHED" }, { publicationState: "PUBLISHED" }, { gradingAvailable: true },
      { chunk: "../../private/dsa/authored" }, { publicArtifactHash: "no-hash" },
      { hashFormat: "unknown-v1" }, { languages: ["javascript"] },
      { languages: ["python", "python", "typescript", "java"] },
      { hiddenSuite: "not-public" },
    ]) {
      const invalid = clone(generated);
      Object.assign(invalid.entries[0]!, change);
      expect(() => parseDsaDraftIndex(invalid)).toThrow();
    }
    const duplicate = clone(generated);
    duplicate.entries[1] = duplicate.entries[0]!;
    expect(() => parseDsaDraftIndex(duplicate)).toThrow();
  });
  it("canonicalizes data independently of insertion order and rejects executable/unbounded values", () => {
    expect(canonicalPublicJson({ b: [true, null], a: "é" })).toBe('{"a":"é","b":[true,null]}');
    expect(canonicalPublicJson({ a: "é", b: [true, null] })).toBe(canonicalPublicJson({ b: [true, null], a: "é" }));
    expect(canonicalPublicJson({ "__proto__": null, value: 1 })).toBe('{"value":1}');
    for (const value of [undefined, () => 1, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, [ , 1], new Date()]) {
      expect(() => canonicalPublicJson(value)).toThrow();
    }
    let invoked = false;
    const getter = Object.defineProperty({}, "secret", { enumerable: true, get() { invoked = true; return 1; } });
    expect(() => canonicalPublicJson(getter)).toThrow();
    expect(invoked).toBe(false);
    const cyclic: { self?: unknown } = {}; cyclic.self = cyclic;
    expect(() => canonicalPublicJson(cyclic)).toThrow();
    let deep: unknown = 0; for (let i = 0; i < 33; i++) deep = [deep];
    expect(() => canonicalPublicJson(deep)).toThrow();
    expect(() => canonicalPublicJson("x".repeat(262145))).toThrow();
  });
  it("keeps one neutral public implementation and an API-identical compatibility entry", () => {
    // Loader interop metadata is not a declared named public export.
    const names = (value: object) => Object.keys(value).filter(name => name !== "default" && name !== "__esModule").sort();
    expect(names(compatiblePublicContract)).toEqual(names(neutralPublicContract));
    for (const name of names(neutralPublicContract) as (keyof typeof neutralPublicContract)[])
      expect(compatiblePublicContract[name]).toBe(neutralPublicContract[name]);
    const bytes = serializeRegisteredPublicIndex();
    expect(compatiblePublicContract.canonicalPublicJson(compatiblePublicContract.parseDsaDraftIndex(JSON.parse(bytes))))
      .toBe(neutralPublicContract.canonicalPublicJson(neutralPublicContract.parseDsaDraftIndex(JSON.parse(bytes))));
    for (const raw of [...authoredProblems, ...javascript]) {
      const fromAlias = compatiblePublicContract.parseDsaPublicArtifact(raw), fromNeutral = neutralPublicContract.parseDsaPublicArtifact(raw);
      expect(compatiblePublicContract.artifactHashInput(fromAlias)).toBe(neutralPublicContract.artifactHashInput(fromNeutral));
      expect(createHash("sha256").update(neutralPublicContract.artifactHashInput(fromNeutral)).digest("hex"))
        .toBe(generated.entries.find(e => e.slug === fromNeutral.slug)!.publicArtifactHash);
    }
    const neutralSource = readFileSync(new URL("../../packages/contracts/src/dsa-public.ts", import.meta.url), "utf8");
    expect(neutralSource).not.toMatch(/(^|\n)\s*(?:import\s|export\s+.*?from\s)|content\/private|functions\/|generate-public-index/);
    const entrySource = readFileSync(new URL("../../content/original/dsa/public-index-contract.ts", import.meta.url), "utf8");
    expect(entrySource).toContain('export * from "../../../packages/contracts/src/dsa-public";');
    expect(entrySource).not.toMatch(/export\s+(?:function|const|type|class)|parseDsaPublicArtifact\s*\(/);
  });
  it("keeps the offline generator outside the loader's runtime dependency imports", () => {
    const source = readFileSync(new URL("../../apps/web/src/features/workspace/dsa-public-loader.ts", import.meta.url), "utf8");
    const staticImports = [...source.matchAll(/from\s+["']([^"']+)["']/g)].map(m => m[1]);
    expect(staticImports).toEqual([
      "../../../../../content/original/dsa/public-index.generated.json",
      "../../../../../content/original/dsa/public-index-contract",
    ]);
    expect(source).not.toMatch(/content\/private|functions\/|generate-public-index|dsa\/authored/);
    expect(source).not.toMatch(/import\s*\(\s*`/);
  });
});
