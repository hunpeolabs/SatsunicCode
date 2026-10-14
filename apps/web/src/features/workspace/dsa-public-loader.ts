/** Inert loading boundary. No production route consumes this module in batch one. */
import generatedIndex from "../../../../../content/original/dsa/public-index.generated.json";
import {
  ALGORITHM_CHUNKS, ALGORITHM_LANGUAGES, SEMANTIC_LANGUAGES,
  bindingOf, canonicalPublicJson, hashPublicArtifact, parseDsaDraftIndex,
  parseDsaPublicArtifact, parseDsaReaderBinding,
  type AlgorithmChunk, type SemanticChunk, type DsaChunk, type DsaDraftIndexEntry,
  type DsaPublicArtifact, type DsaReaderBinding, type PublicDigest,
} from "../../../../../content/original/dsa/public-index-contract";

export const PUBLIC_ALGORITHM_LOADERS = {
  "arrays-a": () => import("../../../../../content/original/dsa/arrays-a").then(m => m.arraysA),
  "arrays-b": () => import("../../../../../content/original/dsa/arrays-b").then(m => m.arraysB),
  "arrays-c": () => import("../../../../../content/original/dsa/arrays-c").then(m => m.arraysC),
  "two-pointers": () => import("../../../../../content/original/dsa/two-pointers").then(m => m.twoPointers),
  "sliding-window": () => import("../../../../../content/original/dsa/sliding-window").then(m => m.slidingWindow),
  "stack": () => import("../../../../../content/original/dsa/stack").then(m => m.stack),
  "binary-search": () => import("../../../../../content/original/dsa/binary-search").then(m => m.binarySearch),
  "linked-list": () => import("../../../../../content/original/dsa/linked-list").then(m => m.linkedList),
  "trees-a": () => import("../../../../../content/original/dsa/trees-a").then(m => m.treesA),
  "trees-b": () => import("../../../../../content/original/dsa/trees-b").then(m => m.treesB),
  "tries-heap": () => import("../../../../../content/original/dsa/tries-heap").then(m => m.triesHeap),
  "backtracking-intervals": () => import("../../../../../content/original/dsa/backtracking-intervals").then(m => m.backtrackingIntervals),
  "graphs-a": () => import("../../../../../content/original/dsa/graphs-a").then(m => m.graphsA),
  "graphs-b": () => import("../../../../../content/original/dsa/graphs-b").then(m => m.graphsB),
  "dp-1d": () => import("../../../../../content/original/dsa/dp-1d").then(m => m.dp1d),
  "dp-2d": () => import("../../../../../content/original/dsa/dp-2d").then(m => m.dp2d),
  "math-geometry": () => import("../../../../../content/original/dsa/math-geometry").then(m => m.mathGeometry),
  "greedy-bit": () => import("../../../../../content/original/dsa/greedy-bit").then(m => m.greedyBit),
} satisfies Record<AlgorithmChunk, () => Promise<unknown>>;

export const PUBLIC_SEMANTIC_LOADERS = {
  "js-semantics": () => import("../../../../../content/original/js/public").then(m => m.javascript),
} satisfies Record<SemanticChunk, () => Promise<unknown>>;
// Source-generated bundled rows are trusted registrations, never caller/URL selectors.
const nativeRows = parseDsaDraftIndex(generatedIndex).entries.filter(entry => entry.interface === "js-semantics-v1");
if (nativeRows.length !== 30 || new Set(nativeRows.map(entry => entry.slug)).size !== 30)
  throw new Error("INVALID_SEMANTIC_REGISTRATION");
export const KNOWN_SEMANTIC_ARTIFACTS: readonly DsaReaderBinding[] = Object.freeze(nativeRows.map(bindingOf));
export type DsaBatchLoaders = Partial<Readonly<Record<DsaChunk, () => Promise<unknown>>>>;
export type DsaPublicLoadError = "INVALID_BINDING" | "UNKNOWN_REVISION" | "BINDING_MISMATCH" |
  "UNREGISTERED_ARTIFACT" | "IMPORT_FAILED" | "INVALID_BATCH" | "ARTIFACT_MISMATCH" |
  "HASH_VERIFICATION_UNAVAILABLE" | "HASH_MISMATCH";
export type DsaPublicLoadResult =
  | Readonly<{ ok: true; stage: "DRAFT"; publicationState: "UNPUBLISHED"; binding: DsaReaderBinding; artifact: DsaPublicArtifact }>
  | Readonly<{ ok: false; error: DsaPublicLoadError }>;
const sameBinding = (a: DsaReaderBinding, b: DsaReaderBinding) =>
  a.slug === b.slug && a.revision === b.revision && a.interface === b.interface &&
  a.hashFormat === b.hashFormat && a.publicArtifactHash === b.publicArtifactHash;
const failed = (error: DsaPublicLoadError): DsaPublicLoadResult => ({ ok: false, error });

/** Dependency injection is for trusted source registrations/tests, never request data. */
export function createDsaPublicLoader(
  rawIndex: unknown,
  options: Readonly<{
    loaders: DsaBatchLoaders;
    knownSemanticArtifacts?: readonly DsaReaderBinding[];
    /** Trusted source-only historical resolver. Never supplied by request/URL data. */
    loadArchivedArtifact?: (binding: DsaReaderBinding) => Promise<DsaPublicLoadResult>;
    digest?: PublicDigest;
  }>,
): (rawBinding: unknown) => Promise<DsaPublicLoadResult> {
  const index = parseDsaDraftIndex(rawIndex);
  const rows = new Map(index.entries.map(entry => [entry.slug + ":" + entry.revision, entry]));
  const loaders = { ...options.loaders }, knownNative = (options.knownSemanticArtifacts ?? []).map(parseDsaReaderBinding);
  for (const native of knownNative) {
    const row = rows.get(native.slug + ":" + native.revision);
    if (native.interface !== "js-semantics-v1" || !row || !sameBinding(native, bindingOf(row))) {
      throw new Error("INVALID_SEMANTIC_REGISTRATION");
    }
  }
  const digest = options.digest;
  const archiveFallback = options.loadArchivedArtifact;
  const pending = new Map<DsaChunk, Promise<readonly DsaPublicArtifact[]>>();
  function readBatch(chunk: DsaChunk): Promise<readonly DsaPublicArtifact[]> {
    const existing = pending.get(chunk);
    if (existing) return existing;
    const load = loaders[chunk];
    if (!load) return Promise.reject(new Error("UNREGISTERED_ARTIFACT"));
    const promise = (async () => {
      let raw: unknown;
      try { raw = await load(); }
      catch { throw new Error("IMPORT_FAILED"); }
      try {
        if (!Array.isArray(raw) || !raw.length || raw.length > 64) throw new Error();
        // Validate the entire batch's data boundary, not just one matching object.
        canonicalPublicJson(raw, 4194304, 524288);
        const artifacts = raw.map(parseDsaPublicArtifact), identities = new Set<string>();
        for (const artifact of artifacts) {
          const key = artifact.slug + ":" + artifact.revision;
          if (identities.has(key) || (chunk === "js-semantics") !== (artifact.interface === "js-semantics-v1")) throw new Error();
          identities.add(key);
        }
        return Object.freeze(artifacts);
      } catch { throw new Error("INVALID_BATCH"); }
    })();
    pending.set(chunk, promise);
    // An app-level rejected promise is never permanently cached. Browser module-fetch
    // failure caching/reload behavior must still be exercised in the later UI batch.
    void promise.catch(() => { if (pending.get(chunk) === promise) pending.delete(chunk); });
    return promise;
  }
  return async rawBinding => {
    let requested: DsaReaderBinding;
    try { requested = parseDsaReaderBinding(rawBinding); }
    catch { return failed("INVALID_BINDING"); }
    const entry = rows.get(requested.slug + ":" + requested.revision);
    if (!entry) {
      if (!archiveFallback) return failed("UNKNOWN_REVISION");
      try { return await archiveFallback(requested); }
      catch { return failed("IMPORT_FAILED"); }
    }
    const expected = bindingOf(entry);
    if (!sameBinding(requested, expected)) return failed("BINDING_MISMATCH");
    if (entry.interface === "js-semantics-v1" && !knownNative.some(native => sameBinding(native, expected))) return failed("UNREGISTERED_ARTIFACT");
    if (!loaders[entry.chunk]) return failed("UNREGISTERED_ARTIFACT");
    let artifacts: readonly DsaPublicArtifact[];
    try { artifacts = await readBatch(entry.chunk); }
    catch (error) {
      return failed(error instanceof Error && error.message === "IMPORT_FAILED" ? "IMPORT_FAILED" : "INVALID_BATCH");
    }
    const artifact = artifacts.find(candidate => candidate.slug === entry.slug && candidate.revision === entry.revision);
    if (!artifact || artifact.interface !== entry.interface || !matchesMetadata(entry, artifact)) return failed("ARTIFACT_MISMATCH");
    let actualHash: string;
    try { actualHash = await hashPublicArtifact(artifact, digest); }
    catch { return failed("HASH_VERIFICATION_UNAVAILABLE"); }
    if (actualHash !== expected.publicArtifactHash) return failed("HASH_MISMATCH");
    return Object.freeze({ ok: true, stage: "DRAFT", publicationState: "UNPUBLISHED", binding: expected, artifact });
  };
}
function matchesMetadata(entry: DsaDraftIndexEntry, artifact: DsaPublicArtifact): boolean {
  const wanted = artifact.interface === "json-solve-v1" ? ALGORITHM_LANGUAGES : SEMANTIC_LANGUAGES;
  const listed: readonly string[] = entry.languages;
  return entry.title.en === artifact.title.en && entry.title.vi === artifact.title.vi &&
    listed.length === wanted.length && wanted.every(language => listed.includes(language));
}
// Construction reads only lightweight generated metadata; no content import runs here.
export const loadDsaPublicArtifact = createDsaPublicLoader(generatedIndex, {
  loaders: { ...PUBLIC_ALGORITHM_LOADERS, ...PUBLIC_SEMANTIC_LOADERS },
  knownSemanticArtifacts: KNOWN_SEMANTIC_ARTIFACTS,
  loadArchivedArtifact: async binding => (await import("./dsa-public-archive-loader")).loadArchivedDsaPublicArtifact(binding),
});
export const publicAlgorithmChunkKeys: readonly AlgorithmChunk[] = ALGORITHM_CHUNKS;
