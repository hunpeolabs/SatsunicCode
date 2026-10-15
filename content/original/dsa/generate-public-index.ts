/** OFFLINE AUTHOR TOOL. Never import from web/runtime modules. No automatic writes. */
import { createHash } from "node:crypto";
import metadata from "../../reference/neetcode-catalog.json";
import stableIds from "./ids.json";
import { currentPublicRevisions, historicalPublicRegistrations, type PublicArchiveRegistration } from "./public-revisions";
import { authoredProblems } from "./authored";
import { javascript } from "../js/public";
import { SEMANTIC_LIMITS, SEMANTIC_HARNESS_REVISION, SEMANTIC_CLOCK_REVISION } from "../js/schema";
import { arraysA } from "./arrays-a";
import { arraysB } from "./arrays-b";
import { arraysC } from "./arrays-c";
import { twoPointers } from "./two-pointers";
import { slidingWindow } from "./sliding-window";
import { stack } from "./stack";
import { binarySearch } from "./binary-search";
import { linkedList } from "./linked-list";
import { treesA } from "./trees-a";
import { treesB } from "./trees-b";
import { triesHeap } from "./tries-heap";
import { backtrackingIntervals } from "./backtracking-intervals";
import { graphsA } from "./graphs-a";
import { graphsB } from "./graphs-b";
import { dp1d } from "./dp-1d";
import { dp2d } from "./dp-2d";
import { mathGeometry } from "./math-geometry";
import { greedyBit } from "./greedy-bit";
import {
  ALGORITHM_CHUNKS, ALGORITHM_LANGUAGES, SEMANTIC_LANGUAGES, PUBLIC_ARTIFACT_HASH_FORMAT, PUBLIC_INDEX_FORMAT,
  artifactHashInput, canonicalPublicJson, parseDsaDraftIndex, parseDsaPublicArtifact,
  PUBLIC_ARCHIVE_FORMAT, PUBLIC_ARCHIVE_MAX_BYTES, PUBLIC_ARCHIVE_MAX_NODES, PUBLIC_ARCHIVE_MAX_ROWS,
  parseDsaReaderBinding, parseDsaPublicArchiveIndex, assertDsaPublicRevisionUnion,
  type AlgorithmChunk, type DsaChunk, type DsaPublicArtifact, type SemanticPublicArtifact,
  type DsaDraftIndex, type DsaDraftIndexEntry, type DsaArchiveIndexEntry, type DsaPublicArchiveIndex,
} from "./public-index-contract";

export type PublicAlgorithmBatch = Readonly<{ chunk: AlgorithmChunk; artifacts: readonly unknown[] }>;
export type PublicSemanticBatch = Readonly<{ chunk: "js-semantics"; artifacts: readonly unknown[] }>;
export type PublicCatalogIdentity = Readonly<{ slug: string; title: string; topic: string; difficulty: string }>;
export const registeredPublicAlgorithmBatches: readonly PublicAlgorithmBatch[] = [
  { chunk: "arrays-a", artifacts: arraysA }, { chunk: "arrays-b", artifacts: arraysB },
  { chunk: "arrays-c", artifacts: arraysC }, { chunk: "two-pointers", artifacts: twoPointers },
  { chunk: "sliding-window", artifacts: slidingWindow }, { chunk: "stack", artifacts: stack },
  { chunk: "binary-search", artifacts: binarySearch }, { chunk: "linked-list", artifacts: linkedList },
  { chunk: "trees-a", artifacts: treesA }, { chunk: "trees-b", artifacts: treesB },
  { chunk: "tries-heap", artifacts: triesHeap }, { chunk: "backtracking-intervals", artifacts: backtrackingIntervals },
  { chunk: "graphs-a", artifacts: graphsA }, { chunk: "graphs-b", artifacts: graphsB },
  { chunk: "dp-1d", artifacts: dp1d }, { chunk: "dp-2d", artifacts: dp2d },
  { chunk: "math-geometry", artifacts: mathGeometry }, { chunk: "greedy-bit", artifacts: greedyBit },
];
export const registeredPublicSemanticBatch: PublicSemanticBatch = {
  chunk: "js-semantics", artifacts: javascript,
};
const TIMED_NATIVE_SLUGS = new Set([
  "sleep", "promise-time-limit", "promise-pool", "cache-with-time-limit", "debounce", "throttle",
]);
function invalid(): never { throw new Error("INVALID_PUBLIC_DSA_INVENTORY"); }
function validateRevisionSelectors(catalog: readonly PublicCatalogIdentity[], selectors: Readonly<Record<string, string>>): void {
  if (Object.keys(selectors).length !== catalog.length) invalid();
  for (const identity of catalog) {
    const original = stableIds[identity.slug as keyof typeof stableIds], selected = selectors[identity.slug];
    if (!original || !Object.hasOwn(selectors, identity.slug) || typeof selected !== "string" ||
      !/^dsa-[0-9]{3}-v[1-9][0-9]*$/.test(selected) || selected.length > 80 ||
      selected.split("-v")[0] !== original.split("-v")[0]) invalid();
  }
}
function validateNative(artifact: SemanticPublicArtifact): void {
  if (artifact.examples.length !== 3 || artifact.harness.id !== artifact.slug ||
    artifact.harness.revision !== SEMANTIC_HARNESS_REVISION ||
    artifact.harness.clockRevision !== (TIMED_NATIVE_SLUGS.has(artifact.slug) ? SEMANTIC_CLOCK_REVISION : undefined) ||
    canonicalPublicJson(artifact.resources) !== canonicalPublicJson(SEMANTIC_LIMITS)) invalid();
}

/** Pure generator: input is public definitions, never private kits or fixtures. */
export function buildPublicIndex(
  batches: readonly PublicAlgorithmBatch[],
  catalog: readonly PublicCatalogIdentity[],
  ids: Readonly<Record<string, string>>,
  semanticBatch: PublicSemanticBatch,
): DsaDraftIndex {
  if (catalog.length !== 450 || new Set(catalog.map(p => p.slug)).size !== 450 ||
    catalog.filter(p => p.topic === "JavaScript").length !== 30 ||
    batches.length !== ALGORITHM_CHUNKS.length ||
    new Set(batches.map(b => b.chunk)).size !== ALGORITHM_CHUNKS.length ||
    ALGORITHM_CHUNKS.some(chunk => !batches.some(b => b.chunk === chunk)) ||
    !semanticBatch || semanticBatch.chunk !== "js-semantics") invalid();
  validateRevisionSelectors(catalog, ids);
  const bySlug = new Map<string, { artifact: DsaPublicArtifact; chunk: DsaChunk }>();
  const revisionOwners = new Set<string>();
  const register = (batch: PublicAlgorithmBatch | PublicSemanticBatch): void => {
    if (!Array.isArray(batch.artifacts) || !batch.artifacts.length || batch.artifacts.length > 64) invalid();
    canonicalPublicJson(batch.artifacts, 4194304, 524288);
    for (const raw of batch.artifacts) {
      const artifact = parseDsaPublicArtifact(raw);
      if ((batch.chunk === "js-semantics") !== (artifact.interface === "js-semantics-v1") ||
        bySlug.has(artifact.slug) || revisionOwners.has(artifact.revision)) invalid();
      if (artifact.interface === "js-semantics-v1") validateNative(artifact);
      bySlug.set(artifact.slug, { artifact, chunk: batch.chunk });
      revisionOwners.add(artifact.revision);
    }
  };
  for (const batch of batches) register(batch);
  const algorithmCount = bySlug.size;
  if (algorithmCount !== 420 || semanticBatch.artifacts.length !== 30) invalid();
  register(semanticBatch);
  if (bySlug.size !== 450) invalid();
  const entries: DsaDraftIndexEntry[] = [];
  for (const identity of catalog) {
    const registered = bySlug.get(identity.slug);
    if (!registered || !Object.hasOwn(ids, identity.slug)) invalid();
    const { artifact, chunk } = registered;
    if ((identity.topic === "JavaScript") !== (artifact.interface === "js-semantics-v1") ||
      artifact.revision !== ids[identity.slug] || artifact.title.en !== identity.title ||
      artifact.topic !== identity.topic || artifact.difficulty !== identity.difficulty) invalid();
    const common = {
      slug: artifact.slug, revision: artifact.revision, hashFormat: PUBLIC_ARTIFACT_HASH_FORMAT,
      publicArtifactHash: createHash("sha256").update(artifactHashInput(artifact), "utf8").digest("hex"),
      title: artifact.title, stage: "DRAFT" as const, publicationState: "UNPUBLISHED" as const,
    };
    if (artifact.interface === "js-semantics-v1") {
      if (chunk !== "js-semantics") invalid();
      entries.push({ ...common, interface: "js-semantics-v1", languages: [...SEMANTIC_LANGUAGES], chunk });
    } else {
      if (chunk === "js-semantics") invalid();
      entries.push({ ...common, interface: "json-solve-v1", languages: [...ALGORITHM_LANGUAGES], chunk });
    }
  }
  return parseDsaDraftIndex({ format: PUBLIC_INDEX_FORMAT, entries });
}

/** Actual source entry point. No handcrafted rows and no source file mutation. */
export function generateRegisteredPublicIndex(): DsaDraftIndex {
  const index = buildPublicIndex(registeredPublicAlgorithmBatches, metadata, currentPublicRevisions, registeredPublicSemanticBatch);
  if (authoredProblems.length !== 420 || new Set(authoredProblems.map(p => p.slug)).size !== 420) invalid();
  const registered = new Map(registeredPublicAlgorithmBatches.flatMap(b => b.artifacts.map(raw => {
    const artifact = parseDsaPublicArtifact(raw);
    return [artifact.slug, canonicalPublicJson(artifact)] as const;
  })));
  for (const raw of authoredProblems) {
    const artifact = parseDsaPublicArtifact(raw);
    if (registered.get(artifact.slug) !== canonicalPublicJson(artifact)) invalid();
  }
  return index;
}

/** Root writes this result to public-index.generated.json only after CPU/write authorization. */
export function serializeRegisteredPublicIndex(): string {
  return canonicalPublicJson(generateRegisteredPublicIndex(), 1048576, 32768) + "\n";
}

export type PublicArchiveFile = Readonly<{ registration: PublicArchiveRegistration; bytes: Uint8Array }>;
/** Freeze a public artifact before replacing its current source definition. No writes. */
export function serializePublicArchiveArtifact(raw: unknown): string {
  return canonicalPublicJson(parseDsaPublicArtifact(raw)) + "\n";
}
/** Pure archive generation from exact registered file bytes; no source evaluation or I/O. */
export function buildPublicArchiveIndex(files: readonly PublicArchiveFile[], rawCurrent: DsaDraftIndex): DsaPublicArchiveIndex {
  const current = parseDsaDraftIndex(rawCurrent);
  if (current.entries.length !== 450 || files.length > PUBLIC_ARCHIVE_MAX_ROWS) invalid();
  validateRevisionSelectors(metadata, Object.fromEntries(current.entries.map(entry => [entry.slug, entry.revision])));
  const paths = new Set<string>(), entries: DsaArchiveIndexEntry[] = [];
  for (const file of files) {
    const cloned: unknown = JSON.parse(canonicalPublicJson(file.registration));
    if (cloned === null || typeof cloned !== "object" || Array.isArray(cloned)) invalid();
    const registration = cloned as Record<string, unknown>;
    if (Object.keys(registration).length !== 2 || !Object.hasOwn(registration, "binding") ||
      !Object.hasOwn(registration, "sourceFile")) invalid();
    const binding = parseDsaReaderBinding(registration.binding), sourceFile = registration.sourceFile;
    const original = stableIds[binding.slug as keyof typeof stableIds];
    if (!original || binding.revision.split("-v")[0] !== original.split("-v")[0] ||
      typeof sourceFile !== "string" || sourceFile !== `archive/${binding.revision}.json` || paths.has(sourceFile) ||
      !(file.bytes instanceof Uint8Array) || file.bytes.byteLength > 262145) invalid();
    paths.add(sourceFile);
    let decoded: string;
    try { decoded = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(file.bytes); }
    catch { invalid(); }
    const artifact = parseDsaPublicArtifact(JSON.parse(decoded));
    const canonical = serializePublicArchiveArtifact(artifact);
    if (decoded !== canonical || artifact.slug !== binding.slug || artifact.revision !== binding.revision ||
      artifact.interface !== binding.interface || createHash("sha256").update(artifactHashInput(artifact), "utf8").digest("hex") !== binding.publicArtifactHash)
      invalid();
    entries.push({ ...binding, title: artifact.title, chunk: `archive:${binding.revision}`,
      languages: artifact.interface === "json-solve-v1" ? [...ALGORITHM_LANGUAGES] : [...SEMANTIC_LANGUAGES],
      stage: "DRAFT", publicationState: "UNPUBLISHED" });
  }
  const order = new Map(metadata.map((identity, index) => [identity.slug, index]));
  entries.sort((a, b) => (order.get(a.slug)! - order.get(b.slug)!) ||
    (a.revision < b.revision ? -1 : a.revision > b.revision ? 1 : 0));
  const archive = parseDsaPublicArchiveIndex({ format: PUBLIC_ARCHIVE_FORMAT, entries });
  assertDsaPublicRevisionUnion(current, archive);
  return archive;
}
/** Root supplies bytes read under its source lease; import/current generation stays inert. */
export function generateRegisteredPublicArchive(bytesByFile: ReadonlyMap<string, Uint8Array> = new Map()): DsaPublicArchiveIndex {
  if (bytesByFile.size !== historicalPublicRegistrations.length) invalid();
  const files = historicalPublicRegistrations.map(registration => {
    const bytes = bytesByFile.get(registration.sourceFile);
    if (!bytes) invalid();
    return { registration, bytes };
  });
  return buildPublicArchiveIndex(files, generateRegisteredPublicIndex());
}
export function serializeRegisteredPublicArchive(bytesByFile: ReadonlyMap<string, Uint8Array> = new Map()): string {
  return canonicalPublicJson(generateRegisteredPublicArchive(bytesByFile), PUBLIC_ARCHIVE_MAX_BYTES, PUBLIC_ARCHIVE_MAX_NODES) + "\n";
}
