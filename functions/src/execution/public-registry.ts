/** Source-generated public data only; no private banks or runtime policies. */
import { createHash } from "node:crypto";
import current from "../../../content/original/dsa/public-index.generated.json";
import archive from "../../../content/original/dsa/public-archive.generated.json";
import catalog from "../../../content/reference/neetcode-catalog.json";
import generated from "./public-artifacts.generated.json";
import { parseDsaDraftIndex, parseDsaPublicArchiveIndex, parseDsaPublicArtifact, parseDsaReaderBinding,
  artifactHashInput, canonicalPublicJson, freezePublicData } from "../../../packages/contracts/src/dsa-public";
import { buildDsaRegistration, type DsaRegistrationPort } from "../studio-dsa";
import type { DsaPublicArtifactPort } from "./published-reader";

export function buildServerDsaPublicRegistry(rawArtifacts: unknown) {
  if (!rawArtifacts || typeof rawArtifacts !== "object" || Array.isArray(rawArtifacts)) throw Error("INVALID_PUBLIC_REGISTRY");
  const value = rawArtifacts as { format?: unknown; artifacts?: unknown };
  if (Object.keys(value).length !== 2 || value.format !== "dsa-server-public-artifacts-v1" || !Array.isArray(value.artifacts))
    throw Error("INVALID_PUBLIC_REGISTRY");
  const index = parseDsaDraftIndex(current), historical = parseDsaPublicArchiveIndex(archive);
  if (value.artifacts.length !== index.entries.length + historical.entries.length) throw Error("INVALID_PUBLIC_REGISTRY");
  const rows = new Map(value.artifacts.map(raw => { const artifact = freezePublicData(parseDsaPublicArtifact(raw));
    return [artifact.revision, artifact] as const; }));
  if (rows.size !== value.artifacts.length) throw Error("INVALID_PUBLIC_REGISTRY");
  for (const entry of [...index.entries, ...historical.entries]) {
    const artifact = rows.get(entry.revision);
    if (!artifact || artifact.slug !== entry.slug || artifact.interface !== entry.interface ||
        createHash("sha256").update(artifactHashInput(artifact)).digest("hex") !== entry.publicArtifactHash ||
        canonicalPublicJson(artifact.title) !== canonicalPublicJson(entry.title) ||
        canonicalPublicJson(Object.keys(artifact.starters).sort()) !== canonicalPublicJson([...entry.languages].sort()))
      throw Error("PUBLIC_ARTIFACT_MISMATCH");
  }
  const archived = new Map(historical.entries.map(entry => [entry.revision, rows.get(entry.revision)!]));
  const registration: DsaRegistrationPort = buildDsaRegistration(current, archive, catalog, archived);
  const artifacts: DsaPublicArtifactPort = Object.freeze({ async get(raw: import("../../../packages/contracts/src/dsa-public").DsaReaderBinding) {
    const binding = parseDsaReaderBinding(raw); registration.get(binding);
    const artifact = rows.get(binding.revision);
    if (!artifact) throw Error("PUBLIC_ARTIFACT_UNAVAILABLE");
    return artifact;
  } });
  return Object.freeze({ registration, artifacts });
}
let cached: ReturnType<typeof buildServerDsaPublicRegistry> | undefined;
export function getServerDsaPublicRegistry() { return cached ??= buildServerDsaPublicRegistry(generated); }
