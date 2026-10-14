/** Public data only. This module grants no publication or execution authority. */
export const PUBLIC_INDEX_FORMAT = "dsa-public-index-v1" as const;
export const PUBLIC_ARCHIVE_FORMAT = "dsa-public-archive-v1" as const;
export const PUBLIC_ARCHIVE_MAX_ROWS = 3150;
export const PUBLIC_ARCHIVE_MAX_PER_SLUG = 7;
export const PUBLIC_REVISION_MAX_BINDINGS = 3600;
export const PUBLIC_ARCHIVE_MAX_BYTES = 4194304;
export const PUBLIC_ARCHIVE_MAX_NODES = 262144;
export const PUBLIC_ARTIFACT_HASH_FORMAT = "dsa-public-artifact-v1" as const;
export const ALGORITHM_CHUNKS = [
  "arrays-a", "arrays-b", "arrays-c", "two-pointers", "sliding-window",
  "stack", "binary-search", "linked-list", "trees-a", "trees-b",
  "tries-heap", "backtracking-intervals", "graphs-a", "graphs-b",
  "dp-1d", "dp-2d", "math-geometry", "greedy-bit",
] as const;
export type AlgorithmChunk = (typeof ALGORITHM_CHUNKS)[number];
// Reserved vocabulary only: there is no native import or registration in this batch.
export type SemanticChunk = "js-semantics";
export type DsaChunk = AlgorithmChunk | SemanticChunk;
export const ALGORITHM_LANGUAGES = ["python", "javascript", "typescript", "java"] as const;
export const SEMANTIC_LANGUAGES = ["javascript", "typescript"] as const;
export type DsaLanguage = (typeof ALGORITHM_LANGUAGES)[number];
export type PublicText = Readonly<{ en: string; vi: string }>;
export type PublicJson = null | boolean | number | string | readonly PublicJson[] |
  { readonly [key: string]: PublicJson };
type PublicBase = {
  readonly slug: string;
  readonly revision: string;
  readonly title: PublicText;
  readonly topic: string;
  readonly difficulty: string;
  readonly statement: PublicText;
  readonly constraints: PublicText;
  readonly hints: readonly PublicText[];
  readonly solution: PublicText;
  readonly authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED";
  readonly gradingAvailable: false;
};
export type AlgorithmPublicArtifact = PublicBase & {
  readonly interface: "json-solve-v1";
  readonly comparison: string; // Descriptive metadata, never learner policy authority.
  readonly examples: readonly { readonly input: PublicJson; readonly output: PublicJson }[];
  readonly starters: Readonly<Record<DsaLanguage, string>>;
};
export const SEMANTIC_RESOURCE_KEYS = [
  "actions", "callbackEvents", "registeredTimers", "activeTimers", "pendingTasks",
  "horizonMs", "delayMs", "arrayLength", "objectProperties", "depth", "valueNodes",
  "stringUnits", "callArguments", "callbackArity", "observedBytes", "observedNodes",
  "observedDepth",
] as const;
/** Structural public seam; no dependency on a temporary or nonexistent native module. */
export type SemanticPublicArtifact = PublicBase & {
  readonly interface: "js-semantics-v1";
  readonly topic: "JavaScript";
  readonly entrypoint: Readonly<{
    kind: "function" | "class" | "prototype" | "generator";
    name: string;
    signature: string;
  }>;
  readonly resources: Readonly<Record<(typeof SEMANTIC_RESOURCE_KEYS)[number], number>>;
  readonly harness: Readonly<{ id: string; revision: string; clockRevision?: string }>;
  readonly examples: readonly Readonly<{ setup: PublicText; calls: PublicText; observed: PublicText }>[];
  readonly starters: Readonly<Record<(typeof SEMANTIC_LANGUAGES)[number], string>>;
};
export type DsaPublicArtifact = AlgorithmPublicArtifact | SemanticPublicArtifact;
export type DsaReaderBinding = Readonly<{
  slug: string;
  revision: string;
  interface: DsaPublicArtifact["interface"];
  hashFormat: typeof PUBLIC_ARTIFACT_HASH_FORMAT;
  publicArtifactHash: string;
}>;
type DraftEntryBase = DsaReaderBinding & Readonly<{
  title: PublicText;
  stage: "DRAFT";
  publicationState: "UNPUBLISHED";
}>;
export type DsaDraftIndexEntry =
  | (DraftEntryBase & Readonly<{ interface: "json-solve-v1"; chunk: AlgorithmChunk; languages: readonly DsaLanguage[] }>)
  | (DraftEntryBase & Readonly<{ interface: "js-semantics-v1"; chunk: SemanticChunk; languages: readonly (typeof SEMANTIC_LANGUAGES)[number][] }>);
export type DsaDraftIndex = Readonly<{
  format: typeof PUBLIC_INDEX_FORMAT;
  entries: readonly DsaDraftIndexEntry[];
}>;
export type DsaArchiveChunk = `archive:${string}`;
export type DsaArchiveIndexEntry = DraftEntryBase & Readonly<{
  chunk: DsaArchiveChunk;
  languages: readonly DsaLanguage[];
}>;
export type DsaPublicArchiveIndex = Readonly<{
  format: typeof PUBLIC_ARCHIVE_FORMAT;
  entries: readonly DsaArchiveIndexEntry[];
}>;
export type PublicDigest = (utf8: Uint8Array) => Promise<string>;

function fail(): never { throw new Error("INVALID_PUBLIC_DSA_DATA"); }
const plain = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value) &&
  (Object.getPrototypeOf(value) === Object.prototype || Object.getPrototypeOf(value) === null);
function fields(value: unknown, required: readonly string[], optional: readonly string[] = []): asserts value is Record<string, unknown> {
  if (!plain(value) || required.some(k => !Object.hasOwn(value, k)) ||
    Object.keys(value).some(k => !required.includes(k) && !optional.includes(k))) fail();
}
function string(value: unknown, max = 60000): asserts value is string {
  if (typeof value !== "string" || !value.trim() || value.length > max) fail();
}
function text(value: unknown): asserts value is PublicText {
  fields(value, ["en", "vi"]);
  string(value.en); string(value.vi);
}
const identifier = (value: unknown): value is string =>
  typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 100;
const slug = (value: unknown): value is string => identifier(value) && value.length <= 80;
const revision = (value: unknown): value is string =>
  typeof value === "string" && /^dsa-[0-9]{3}-v[1-9][0-9]*$/.test(value) && value.length <= 80;
const hash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
function languages(value: unknown, wanted: readonly string[]): void {
  if (!Array.isArray(value) || value.length !== wanted.length ||
    new Set(value).size !== wanted.length || wanted.some(k => !value.includes(k))) fail();
}
export function freezePublicData<T>(value: T): T {
  if (value !== null && typeof value === "object") {
    for (const child of Object.values(value)) freezePublicData(child);
    Object.freeze(value);
  }
  return value;
}

/** Stable, bounded JSON data serialization; no getters, toJSON, callbacks or coercion. */
export function canonicalPublicJson(raw: unknown, maxBytes = 262144, maxNodes = 131072): string {
  const encoder = new TextEncoder(), seen = new Set<object>(), chunks: string[] = [];
  let bytes = 0, nodes = 0;
  const append = (piece: string) => {
    bytes += encoder.encode(piece).byteLength;
    if (bytes > maxBytes) fail();
    chunks.push(piece);
  };
  const quote = (value: string) => {
    if (value.length > maxBytes) fail();
    append(JSON.stringify(value));
  };
  const visit = (value: unknown, depth: number): void => {
    if (++nodes > maxNodes || depth > 32) fail();
    if (value === null || typeof value === "boolean") { append(JSON.stringify(value)); return; }
    if (typeof value === "number") {
      if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) fail();
      append(JSON.stringify(value)); return;
    }
    if (typeof value === "string") { quote(value); return; }
    if (typeof value !== "object" || seen.has(value)) fail();
    const array = Array.isArray(value);
    if (!array && !plain(value)) fail();
    const own = Reflect.ownKeys(value);
    if (own.length > maxNodes) fail();
    const descriptors = Object.getOwnPropertyDescriptors(value), keys = Object.keys(value);
    for (const key of own) {
      if (typeof key !== "string") fail();
      if (array && key === "length") continue;
      const descriptor = descriptors[key];
      if (!descriptor?.enumerable || !Object.hasOwn(descriptor, "value")) fail();
    }
    if (array && (keys.length !== value.length || keys.some((k, i) => k !== String(i)))) fail();
    if (!array) keys.sort();
    seen.add(value); append(array ? "[" : "{");
    keys.forEach((key, i) => {
      if (i) append(",");
      if (!array) { quote(key); append(":"); }
      visit(descriptors[key]!.value, depth + 1);
    });
    append(array ? "]" : "}"); seen.delete(value);
  };
  visit(raw, 0);
  return chunks.join("");
}
function cloneData(raw: unknown, bytes?: number, nodes?: number): unknown {
  return JSON.parse(canonicalPublicJson(raw, bytes, nodes));
}
export function parseDsaReaderBinding(raw: unknown): DsaReaderBinding {
  const value = cloneData(raw);
  fields(value, ["slug", "revision", "interface", "hashFormat", "publicArtifactHash"]);
  if (!slug(value.slug) || !revision(value.revision) ||
    (value.interface !== "json-solve-v1" && value.interface !== "js-semantics-v1") ||
    value.hashFormat !== PUBLIC_ARTIFACT_HASH_FORMAT || !hash(value.publicArtifactHash)) fail();
  return freezePublicData(value as unknown as DsaReaderBinding);
}
export function parseDsaDraftIndex(raw: unknown): DsaDraftIndex {
  const value = cloneData(raw, 1048576, 32768);
  fields(value, ["format", "entries"]);
  if (value.format !== PUBLIC_INDEX_FORMAT || !Array.isArray(value.entries) ||
    value.entries.length > 450) fail();
  const identities = new Set<string>(), revisions = new Map<string, string>();
  for (const entry of value.entries) {
    fields(entry, ["slug", "revision", "interface", "hashFormat", "publicArtifactHash", "title", "stage", "publicationState", "chunk", "languages"]);
    parseDsaReaderBinding({ slug: entry.slug, revision: entry.revision, interface: entry.interface,
      hashFormat: entry.hashFormat, publicArtifactHash: entry.publicArtifactHash });
    text(entry.title);
    if (entry.title.en.length > 160 || entry.title.vi.length > 160 ||
      entry.stage !== "DRAFT" || entry.publicationState !== "UNPUBLISHED") fail();
    if (entry.interface === "json-solve-v1") {
      if (!(ALGORITHM_CHUNKS as readonly unknown[]).includes(entry.chunk)) fail();
      languages(entry.languages, ALGORITHM_LANGUAGES);
    } else {
      if (entry.chunk !== "js-semantics") fail();
      languages(entry.languages, SEMANTIC_LANGUAGES);
    }
    const key = String(entry.slug) + ":" + String(entry.revision), oldSlug = revisions.get(String(entry.revision));
    if (identities.has(key) || (oldSlug !== undefined && oldSlug !== entry.slug)) fail();
    identities.add(key); revisions.set(String(entry.revision), String(entry.slug));
  }
  return freezePublicData(value as unknown as DsaDraftIndex);
}
/** Historical registration only; no publication or execution authority. */
export function parseDsaPublicArchiveIndex(raw: unknown): DsaPublicArchiveIndex {
  const value = cloneData(raw, PUBLIC_ARCHIVE_MAX_BYTES, PUBLIC_ARCHIVE_MAX_NODES);
  fields(value, ["format", "entries"]);
  if (value.format !== PUBLIC_ARCHIVE_FORMAT || !Array.isArray(value.entries) ||
    value.entries.length > PUBLIC_ARCHIVE_MAX_ROWS) fail();
  const revisions = new Set<string>(), counts = new Map<string, number>();
  for (const entry of value.entries) {
    fields(entry, ["slug", "revision", "interface", "hashFormat", "publicArtifactHash", "title", "stage", "publicationState", "chunk", "languages"]);
    parseDsaReaderBinding({ slug: entry.slug, revision: entry.revision, interface: entry.interface,
      hashFormat: entry.hashFormat, publicArtifactHash: entry.publicArtifactHash });
    text(entry.title);
    if (entry.title.en.length > 160 || entry.title.vi.length > 160 ||
      entry.stage !== "DRAFT" || entry.publicationState !== "UNPUBLISHED" ||
      entry.chunk !== `archive:${String(entry.revision)}` || revisions.has(String(entry.revision))) fail();
    languages(entry.languages, entry.interface === "json-solve-v1" ? ALGORITHM_LANGUAGES : SEMANTIC_LANGUAGES);
    const count = (counts.get(String(entry.slug)) ?? 0) + 1;
    if (count > PUBLIC_ARCHIVE_MAX_PER_SLUG) fail();
    counts.set(String(entry.slug), count); revisions.add(String(entry.revision));
  }
  return freezePublicData(value as unknown as DsaPublicArchiveIndex);
}
/** Validate distinct revision ownership across a current selector and its history. */
export function assertDsaPublicRevisionUnion(current: DsaDraftIndex, archive: DsaPublicArchiveIndex): void {
  if (current.entries.length + archive.entries.length > PUBLIC_REVISION_MAX_BINDINGS) fail();
  const selected = new Map<string, DsaDraftIndexEntry>(), revisions = new Set<string>();
  const counts = new Map<string, number>();
  for (const entry of current.entries) {
    if (selected.has(entry.slug) || revisions.has(entry.revision)) fail();
    selected.set(entry.slug, entry); revisions.add(entry.revision); counts.set(entry.slug, 1);
  }
  for (const entry of archive.entries) {
    const now = selected.get(entry.slug), count = (counts.get(entry.slug) ?? 0) + 1;
    if (!now || revisions.has(entry.revision) || entry.interface !== now.interface ||
      entry.revision.split("-v")[0] !== now.revision.split("-v")[0] ||
      count > PUBLIC_ARCHIVE_MAX_PER_SLUG + 1) fail();
    revisions.add(entry.revision); counts.set(entry.slug, count);
  }
}
export function parseDsaPublicArtifact(raw: unknown): DsaPublicArtifact {
  const value = cloneData(raw);
  if (!plain(value)) fail();
  const common = ["slug", "revision", "title", "topic", "difficulty", "interface", "statement", "constraints", "examples", "hints", "solution", "starters", "authorship", "gradingAvailable"];
  if (value.interface === "json-solve-v1") fields(value, [...common, "comparison"]);
  else if (value.interface === "js-semantics-v1") fields(value, [...common, "entrypoint", "harness", "resources"]);
  else fail();
  if (!slug(value.slug) || !revision(value.revision) || value.authorship !== "INDEPENDENT_DRAFT_REVIEW_REQUIRED" || value.gradingAvailable !== false) fail();
  for (const k of ["title", "statement", "constraints", "solution"]) text(value[k]);
  text(value.title);
  if (value.title.en.length > 160 || value.title.vi.length > 160) fail();
  string(value.topic, 100); string(value.difficulty, 100);
  if (!Array.isArray(value.hints) || !value.hints.length || value.hints.length > 32) fail();
  value.hints.forEach(text);
  if (!Array.isArray(value.examples) || value.examples.length < 3 || value.examples.length > 10) fail();
  const supported = value.interface === "json-solve-v1" ? ALGORITHM_LANGUAGES : SEMANTIC_LANGUAGES;
  fields(value.starters, supported);
  for (const language of supported) string(value.starters[language], 12000);
  if (value.interface === "json-solve-v1") {
    if (value.topic === "JavaScript" || !identifier(value.comparison)) fail();
    for (const example of value.examples) fields(example, ["input", "output"]);
  } else {
    if (value.topic !== "JavaScript") fail();
    fields(value.entrypoint, ["kind", "name", "signature"]);
    if (!( ["function", "class", "prototype", "generator"] as readonly unknown[]).includes(value.entrypoint.kind)) fail();
    string(value.entrypoint.name, 160); string(value.entrypoint.signature, 4000);
    fields(value.harness, ["id", "revision"], ["clockRevision"]);
    if (!identifier(value.harness.id) || !identifier(value.harness.revision) ||
      (Object.hasOwn(value.harness, "clockRevision") && !identifier(value.harness.clockRevision))) fail();
    fields(value.resources, SEMANTIC_RESOURCE_KEYS);
    for (const key of SEMANTIC_RESOURCE_KEYS) {
      const limit = value.resources[key];
      if (typeof limit !== "number" || !Number.isSafeInteger(limit) || limit < 0 || limit > 1000000) fail();
    }
    for (const example of value.examples) {
      fields(example, ["setup", "calls", "observed"]);
      text(example.setup); text(example.calls); text(example.observed);
    }
  }
  return freezePublicData(value as unknown as DsaPublicArtifact);
}
export function artifactHashInput(artifact: DsaPublicArtifact): string {
  return PUBLIC_ARTIFACT_HASH_FORMAT + "\n" + canonicalPublicJson(artifact);
}
export const browserPublicDigest: PublicDigest = async utf8 => {
  if (!globalThis.crypto?.subtle) throw new Error("PUBLIC_HASH_UNAVAILABLE");
  const bytes = await globalThis.crypto.subtle.digest("SHA-256", new Uint8Array(utf8));
  return [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, "0")).join("");
};
export async function hashPublicArtifact(artifact: DsaPublicArtifact, digest: PublicDigest = browserPublicDigest): Promise<string> {
  const result = await digest(new TextEncoder().encode(artifactHashInput(artifact)));
  if (!hash(result)) throw new Error("PUBLIC_HASH_UNAVAILABLE");
  return result;
}
export function bindingOf(entry: DsaDraftIndexEntry | DsaArchiveIndexEntry): DsaReaderBinding {
  return parseDsaReaderBinding({ slug: entry.slug, revision: entry.revision, interface: entry.interface,
    hashFormat: entry.hashFormat, publicArtifactHash: entry.publicArtifactHash });
}
