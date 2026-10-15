/** Historical public data only. This module is lazy-loaded on an absent current revision. */
import currentIndex from "../../../../../content/original/dsa/public-index.generated.json";
import generatedArchive from "../../../../../content/original/dsa/public-archive.generated.json";
import {
  assertDsaPublicRevisionUnion, bindingOf, hashPublicArtifact, parseDsaDraftIndex,
  parseDsaPublicArchiveIndex, parseDsaPublicArtifact, parseDsaReaderBinding,
  type DsaArchiveChunk, type DsaPublicArtifact, type DsaReaderBinding, type PublicDigest,
} from "../../../../../content/original/dsa/public-index-contract";
import type { DsaPublicLoadError, DsaPublicLoadResult } from "./dsa-public-loader";

// Literal imports preserve immutable historical bindings without accepting runtime paths.
export const PUBLIC_ARCHIVE_LOADERS: Partial<Readonly<Record<DsaArchiveChunk, () => Promise<unknown>>>> = Object.freeze({
  "archive:dsa-005-v1": () => import("../../../../../content/original/dsa/archive/dsa-005-v1.json").then(m => m.default),
  "archive:dsa-017-v1": () => import("../../../../../content/original/dsa/archive/dsa-017-v1.json").then(m => m.default),
  "archive:dsa-276-v1": () => import("../../../../../content/original/dsa/archive/dsa-276-v1.json").then(m => m.default),
  "archive:dsa-280-v1": () => import("../../../../../content/original/dsa/archive/dsa-280-v1.json").then(m => m.default),
  "archive:dsa-281-v1": () => import("../../../../../content/original/dsa/archive/dsa-281-v1.json").then(m => m.default),
  "archive:dsa-284-v1": () => import("../../../../../content/original/dsa/archive/dsa-284-v1.json").then(m => m.default),
  "archive:dsa-291-v1": () => import("../../../../../content/original/dsa/archive/dsa-291-v1.json").then(m => m.default),
  "archive:dsa-294-v1": () => import("../../../../../content/original/dsa/archive/dsa-294-v1.json").then(m => m.default),
  "archive:dsa-329-v1": () => import("../../../../../content/original/dsa/archive/dsa-329-v1.json").then(m => m.default),
  "archive:dsa-434-v1": () => import("../../../../../content/original/dsa/archive/dsa-434-v1.json").then(m => m.default),
  "archive:dsa-443-v1": () => import("../../../../../content/original/dsa/archive/dsa-443-v1.json").then(m => m.default),
});
const sameBinding = (a: DsaReaderBinding, b: DsaReaderBinding) =>
  a.slug === b.slug && a.revision === b.revision && a.interface === b.interface &&
  a.hashFormat === b.hashFormat && a.publicArtifactHash === b.publicArtifactHash;
const failed = (error: DsaPublicLoadError): DsaPublicLoadResult => ({ ok: false, error });

/** Trusted dependency injection for source registrations/tests only. One artifact per chunk. */
export function createDsaPublicArchiveLoader(rawCurrent: unknown, rawArchive: unknown, options: Readonly<{
  loaders: Partial<Readonly<Record<DsaArchiveChunk, () => Promise<unknown>>>>;
  digest?: PublicDigest;
}>): (rawBinding: unknown) => Promise<DsaPublicLoadResult> {
  const current = parseDsaDraftIndex(rawCurrent), archive = parseDsaPublicArchiveIndex(rawArchive);
  assertDsaPublicRevisionUnion(current, archive);
  const rows = new Map(archive.entries.map(entry => [entry.slug + ":" + entry.revision, entry]));
  const loaders = { ...options.loaders }, chunks = new Set(archive.entries.map(entry => entry.chunk));
  if (Object.keys(loaders).length !== chunks.size ||
    Object.keys(loaders).some(chunk => !chunks.has(chunk as DsaArchiveChunk)) ||
    [...chunks].some(chunk => typeof loaders[chunk] !== "function")) throw new Error("INVALID_ARCHIVE_REGISTRATION");
  const digest = options.digest, pending = new Map<DsaArchiveChunk, Promise<DsaPublicArtifact>>();
  function read(chunk: DsaArchiveChunk): Promise<DsaPublicArtifact> {
    const existing = pending.get(chunk);
    if (existing) return existing;
    const load = loaders[chunk];
    if (!load) return Promise.reject(new Error("UNREGISTERED_ARTIFACT"));
    const promise = (async () => {
      let raw: unknown;
      try { raw = await load(); } catch { throw new Error("IMPORT_FAILED"); }
      try { return parseDsaPublicArtifact(raw); } catch { throw new Error("INVALID_BATCH"); }
    })();
    pending.set(chunk, promise);
    void promise.catch(() => { if (pending.get(chunk) === promise) pending.delete(chunk); });
    return promise;
  }
  return async rawBinding => {
    let requested: DsaReaderBinding;
    try { requested = parseDsaReaderBinding(rawBinding); } catch { return failed("INVALID_BINDING"); }
    const entry = rows.get(requested.slug + ":" + requested.revision);
    if (!entry) return failed("UNKNOWN_REVISION");
    const expected = bindingOf(entry);
    if (!sameBinding(requested, expected)) return failed("BINDING_MISMATCH");
    let artifact: DsaPublicArtifact;
    try { artifact = await read(entry.chunk); }
    catch (error) { return failed(error instanceof Error && error.message === "IMPORT_FAILED" ? "IMPORT_FAILED" : "INVALID_BATCH"); }
    if (artifact.slug !== entry.slug || artifact.revision !== entry.revision || artifact.interface !== entry.interface ||
      artifact.title.en !== entry.title.en || artifact.title.vi !== entry.title.vi) return failed("ARTIFACT_MISMATCH");
    let actualHash: string;
    try { actualHash = await hashPublicArtifact(artifact, digest); } catch { return failed("HASH_VERIFICATION_UNAVAILABLE"); }
    if (actualHash !== expected.publicArtifactHash) return failed("HASH_MISMATCH");
    return Object.freeze({ ok: true, stage: "DRAFT", publicationState: "UNPUBLISHED", binding: expected, artifact });
  };
}
export const loadArchivedDsaPublicArtifact = createDsaPublicArchiveLoader(currentIndex, generatedArchive, {
  loaders: PUBLIC_ARCHIVE_LOADERS,
});
