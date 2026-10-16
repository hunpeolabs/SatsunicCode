import { createHash } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { z } from "zod/v3";
import { loadDsaRuntime } from "../../functions/src/dsa-runtime";
import { decodeDsaRuntimeBank } from "../../functions/src/dsa-runtime-bank";
import { getServerDsaPublicRegistry } from "../../functions/src/execution/public-registry";
import { dsaFixedPolicySchema, integritySchema, metadataHash, requireFixedDsaQualification } from "../../functions/src/execution/proofs";
import { vercelRunnerProfileSchema } from "../../functions/src/execution/vercel-identity";
import { resolveDsaPublication, dsaPublicationEvidenceDigest } from "../../functions/src/studio-dsa";
import { runnerInputProjection } from "../../functions/src/execution/json-grader";
import { parseNativeBank, assertNativeBankSelection, resolveNativeBank } from "../../functions/src/execution/native-grader";
import { parseDsaPublicArtifact } from "../../packages/contracts/src/dsa-public";

const hash = z.string().regex(/^[a-f0-9]{64}$/);
const instant = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const record = z.record(z.string().min(1).max(180), z.unknown());
const packetSchema = z.object({
  format: z.literal("feedcode-runtime-activation-input-v1"),
  implementationRevision: hash, expiresAtMs: instant,
  limits: z.object({ daily: z.number().int().min(1).max(20), concurrent: z.literal(1) }).strict(),
  profiles: z.array(z.object({ profile: vercelRunnerProfileSchema, qualification: z.unknown(),
    evidenceUtf8: z.string().min(1).max(2097152) }).strict()).min(1).max(2),
  entries: z.array(z.unknown()).min(1).max(32768),
  qualifications: record, banks: record, publications: record,
  integrity: z.unknown(), credential: z.unknown(),
}).strict();

// Mirrors the worker's private metadata schema; never imports/calls its secret reader.
const credentialSchema = z.object({
  format: z.literal("feedcode-runtime-credential-v1"), enabled: z.literal(true),
  teamId: z.literal("team_dtLGNjdUdVHnPLE22vOJlugW"), projectId: z.literal("prj_4AsB83CJcDdimYUe6aqieEoOWoIt"),
  resource: z.string().regex(/^projects\/295420145391\/secrets\/feedcode-vercel-sandbox-runtime\/versions\/[1-9][0-9]{0,8}$/),
  tokenMode: z.literal("EXPLICIT_NON_JWT_PAT"), providerScope: z.literal("EXACT_PROJECT_NOT_SANDBOX_ONLY"),
  scopeEvidenceHash: hash, tokenSha256: hash, issuedAtBasis: z.literal("CREATION_OBSERVED"), issuedAtMs: instant,
  expiryBasis: z.literal("PROVIDER_UI_DATE_CONSERVATIVE_OPERATIONAL_CUTOFF"),
  providerExpiresOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), expiresAtMs: instant,
}).strict();
const sha = (s: string) => createHash("sha256").update(s).digest("hex");
const fail = (code: string): never => { throw Error(code); };
type Document = { path: string; value: unknown };

/** Pure, offline structural composition. Neither hashes nor QUALIFIED input labels
 * authenticate provider evidence. Independent provenance/coverage review and live
 * precondition readback remain mandatory. This function grants no mutation port. */
export async function buildRuntimeActivation(inputUtf8: string, pins: {
  inputSha256: string; implementationRevision: string; nowMs: number;
}) {
  hash.parse(pins.inputSha256); hash.parse(pins.implementationRevision); instant.parse(pins.nowMs);
  if (Buffer.byteLength(inputUtf8) > 67108864 || sha(inputUtf8) !== pins.inputSha256) fail("INPUT_PIN_MISMATCH");
  const input = packetSchema.parse(JSON.parse(inputUtf8));
  if (input.implementationRevision !== pins.implementationRevision) fail("SOURCE_PIN_MISMATCH");
  if (input.expiresAtMs <= pins.nowMs) fail("EXPIRED_ACTIVATION");
  const immutable = new Map<string, unknown>(), preconditions = new Map<string, string>();
  const put = (path: string, value: unknown) => {
    if (Buffer.byteLength(JSON.stringify(value)) > 900000) fail("DOCUMENT_SIZE_LIMIT");
    if (immutable.has(path) && metadataHash(immutable.get(path)) !== metadataHash(value)) fail("DOCUMENT_COLLISION");
    immutable.set(path, value);
  };
  const integrity = integritySchema.parse(input.integrity);
  if (integrity.mode !== "OPEN") fail("INTEGRITY_UNAVAILABLE");
  preconditions.set("executionResultIntegrity/current", metadataHash(integrity));
  const credential = credentialSchema.parse(input.credential), uiDate = Date.parse(credential.providerExpiresOn + "T00:00:00.000Z");
  if (credential.issuedAtMs > pins.nowMs || credential.expiresAtMs <= pins.nowMs + 120000 ||
      credential.expiresAtMs < input.expiresAtMs + 120000 || credential.expiresAtMs <= credential.issuedAtMs ||
      credential.expiresAtMs - credential.issuedAtMs > 90 * 86400000 || !Number.isFinite(uiDate) ||
      new Date(uiDate).toISOString().slice(0, 10) !== credential.providerExpiresOn || credential.expiresAtMs > uiDate - 14 * 3600000)
    fail("CREDENTIAL_METADATA_UNAVAILABLE");
  const credentialRevision = metadataHash(credential);
  put(`executionRuntimeCredentials/${credentialRevision}`, credential);
  const profiles = input.profiles.map(({ profile, qualification, evidenceUtf8 }) => {
    if (profile.vcpus !== 2 || profile.providerMemoryMb !== 4096) fail("RESOURCE_CONTRACT_MISMATCH");
    const q = z.object({ evidenceHash: hash, expiresAtMs: instant }).passthrough().parse(qualification);
    if (sha(evidenceUtf8) !== q.evidenceHash || q.expiresAtMs < input.expiresAtMs) fail("PROFILE_EVIDENCE_MISMATCH");
    // Full qualification schema, source/profile binding and validity checked by loadDsaRuntime below.
    const qualificationHash = metadataHash(qualification);
    put(`executionRuntimeQualifications/${qualificationHash}`, qualification);
    return { profile, qualificationHash };
  }).sort((a, b) => a.qualificationHash.localeCompare(b.qualificationHash));
  const entries = input.entries.map(raw => {
    const row = z.object({ policy: dsaFixedPolicySchema }).passthrough().parse(raw);
    return { raw, policy: row.policy, key: metadataHash(row.policy.dsa.selection) };
  }).sort((a, b) => a.key.localeCompare(b.key));
  const shardIds: string[] = [];
  let chunk: unknown[] = [], totalBytes = 0;
  const flush = () => {
    if (!chunk.length) return;
    const shard = { format: "feedcode-runtime-registration-shard-v1", entries: chunk };
    totalBytes += Buffer.byteLength(JSON.stringify(shard));
    const id = metadataHash(shard); put(`executionRuntimeRegistrationShards/${id}`, shard); shardIds.push(id); chunk = [];
  };
  for (const entry of entries) {
    if (chunk.length === 128 || Buffer.byteLength(JSON.stringify({ format: "feedcode-runtime-registration-shard-v1", entries: [...chunk, entry.raw] })) > 900000) flush();
    chunk.push(entry.raw);
  }
  flush();
  if (shardIds.length > 256 || totalBytes > 33554432) fail("REGISTRATION_SIZE_LIMIT");
  const manifest = { format: "feedcode-runtime-manifest-v1", implementationRevision: input.implementationRevision,
    enabled: true, expiresAtMs: input.expiresAtMs, profiles, registrationShards: shardIds, limits: input.limits };
  const runtimeRevision = metadataHash(manifest);
  put(`executionRuntimeManifests/${runtimeRevision}`, manifest);
  const db = { doc: (path: string) => ({ get: async () => ({ data: () => immutable.get(path) }) }) } as unknown as Firestore;
  const runtime = await loadDsaRuntime(db, runtimeRevision, () => pins.nowMs, false,
    { revision: pins.implementationRevision, compatibleImplementationRevisions: [] });
  const registry = getServerDsaPublicRegistry(), usedBanks = new Set<string>(), usedQualifications = new Set<string>();
  const tuples = new Map<string, { examples: number; modes: Set<string> }>();
  const publications = new Map<string, Awaited<ReturnType<typeof resolveDsaPublication>>>();
  const read = { get: async (path: string) => {
    const value = input.publications[path];
    if (value !== undefined) preconditions.set(path, metadataHash(value));
    return value;
  } };
  for (const { policy: p } of entries) {
    const registration = runtime.executions.lookup(p.dsa.selection);
    if (!registration) fail("REGISTRATION_UNAVAILABLE");
    const q = requireFixedDsaQualification(input.qualifications[p.qualificationId], p, pins.nowMs, true);
    if (p.expiresAtMs < input.expiresAtMs || q.dispatchUntilMs < input.expiresAtMs) fail("QUALIFICATION_WINDOW_MISMATCH");
    if (p.binding.testRevision !== `sha256-${p.suiteDigest}`) fail("BANK_REVISION_MISMATCH");
    preconditions.set(`executionQualifications/${p.qualificationId}`, metadataHash(q)); usedQualifications.add(p.qualificationId);
    const bank = decodeDsaRuntimeBank(input.banks[p.suiteDigest], p.suiteDigest);
    if (p.interface === "js-semantics-v1") {
      const native = parseNativeBank(bank); assertNativeBankSelection(native, p.dsa.selection);
      if (metadataHash(native) !== metadataHash(resolveNativeBank(p.dsa.selection))) fail("NATIVE_BANK_SOURCE_MISMATCH");
    } else {
      const projection = runnerInputProjection(bank);
      if (projection.problemRevision !== p.binding.problemRevision || projection.comparison !== p.comparison ||
          projection.comparisonRevision !== p.comparisonRevision) fail("BANK_POLICY_MISMATCH");
      if (p.dsa.selection.mode === "run") {
        const artifact = parseDsaPublicArtifact(await registry.artifacts.get(registration!.publicBinding));
        if (artifact.interface !== "json-solve-v1") fail("BANK_POLICY_MISMATCH");
        const example = artifact.examples[p.dsa.selection.publicExampleOrdinal];
        const rows = z.object({ cases: z.array(z.object({ input: z.unknown(), expected: z.unknown() }).passthrough()) }).passthrough().parse(bank).cases;
        if (!example || rows.length !== 1 || metadataHash({ input: rows[0]!.input, output: rows[0]!.expected }) !== metadataHash(example))
          fail("RUN_EXAMPLE_MISMATCH");
      }
    }
    usedBanks.add(p.suiteDigest); put(`executionRuntimeFixtureBanks/${p.suiteDigest}`, input.banks[p.suiteDigest]);
    const binding = registration!.publicBinding, pairKey = `${binding.slug}--${binding.revision}`;
    if (!publications.has(pairKey)) publications.set(pairKey, await resolveDsaPublication(read, binding.slug, binding.revision, registry.registration));
    const publication = publications.get(pairKey)!;
    if (publication.state !== "PUBLISHED" || metadataHash(publication.pair.binding) !== metadataHash(binding) ||
        dsaPublicationEvidenceDigest(publication.pair, publication.en, publication.vi) !== p.dsa.publicationEvidenceDigest)
      fail("PUBLICATION_UNAVAILABLE");
    const tupleKey = `${binding.slug}/${binding.revision}/${p.language}`, tuple = tuples.get(tupleKey) ?? { examples: registration!.exampleCount, modes: new Set<string>() };
    tuple.modes.add(p.dsa.selection.mode === "submit" ? "submit" : `run/${p.dsa.selection.publicExampleOrdinal}`); tuples.set(tupleKey, tuple);
  }
  if (usedBanks.size !== Object.keys(input.banks).length || usedQualifications.size !== Object.keys(input.qualifications).length)
    fail("UNUSED_AUTHORITY_INPUT");
  for (const tuple of tuples.values()) {
    if (!tuple.modes.has("submit") || Array.from({ length: tuple.examples }, (_, i) => `run/${i}`).some(key => !tuple.modes.has(key)))
      fail("INCOMPLETE_RUN_SUBMIT_TUPLE");
  }
  const documents: Document[] = [...immutable].sort(([a], [b]) => a.localeCompare(b)).map(([path, value]) => ({ path, value }));
  return {
    format: "feedcode-runtime-activation-package-v1" as const,
    status: "PREPARED_OFFLINE_NOT_PROVIDER_VERIFIED" as const,
    implementationIdentity: "EXTERNALLY_ASSERTED_NOT_VERIFIED" as const,
    inputSha256: pins.inputSha256, implementationRevision: input.implementationRevision,
    runtimeRevision, credentialRevision, expiresAtMs: input.expiresAtMs,
    counts: { profiles: profiles.length, entries: entries.length, tuples: tuples.size, banks: usedBanks.size, shards: shardIds.length },
    immutableDocuments: documents,
    requiredExisting: [...preconditions].sort(([a], [b]) => a.localeCompare(b)).map(([path, metadataSha256]) => ({ path, metadataSha256 })),
    remainingGates: ["INDEPENDENT_PROVIDER_EVIDENCE_AND_COVERAGE_REVIEW", "LIVE_PUBLICATION_AND_AUTHORITY_READBACK",
      "CREDENTIAL_PAYLOAD_VERIFICATION", "FINANCIAL_ADMISSION", "EXACT_DEPLOYED_SOURCE", "AUTHENTICATED_PRODUCTION_RUN_SUBMIT"],
  };
}
