import { z } from "zod/v3";
import { parseDsaReaderBinding, parseDsaPublicArtifact } from "../../packages/contracts/src/dsa-public";
import { dsaExecutionContextSchema } from "../../packages/contracts/src/execution";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { getServerDsaPublicRegistry } from "../../functions/src/execution/public-registry";
import { metadataHash, dsaFixedPolicySchema, qualifiedDsaFixedPolicyHash } from "../../functions/src/execution/proofs";
import { buildDsaExecutionRegistration, dsaExecutionRegistrationDigest } from "../../functions/src/execution/registration";
import { vercelRunnerProfileSchema, vercelRunnerProfileHash, vercelProviderScopeHash } from "../../functions/src/execution/vercel-identity";
import { decodeDsaRuntimeBank } from "../../functions/src/dsa-runtime-bank";
import { runnerInputProjection } from "../../functions/src/execution/json-grader";
import { resolveNativeBank, parseNativeBank, assertNativeBankSelection, NATIVE_COMPARISON_REVISION, NATIVE_GRADER_REVISION } from "../../functions/src/execution/native-grader";
import { resolveDsaPublication, dsaPublicationEvidenceDigest } from "../../functions/src/studio-dsa";

const hash = z.string().regex(/^[a-f0-9]{64}$/);
const instant = z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const descriptorSchema = z.object({
  format: z.literal("feedcode-runtime-driver-descriptor-v1"),
  implementationRevision: hash, profileHash: hash,
  language: z.enum(["python", "javascript", "typescript", "java"]),
  interface: z.enum(["json-solve-v1", "js-semantics-v1"]),
  runtimeRevision: z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/), preIoProfileHash: hash,
  qualificationRevision: z.number().int().min(1).max(1000000000),
  verifiedAtMs: instant, expiresAtMs: instant,
  worstCostMicroUsd: z.number().int().positive().max(80000000),
  native: z.object({ observerHash: hash, clockHash: hash, schemaHash: hash }).strict().optional(),
}).strict();
const bankReference = z.object({ suiteDigest: hash, record: z.unknown() }).strict();
const inputSchema = z.object({
  format: z.literal("feedcode-runtime-policy-candidate-input-v1"),
  descriptor: descriptorSchema, profile: vercelRunnerProfileSchema, publicBinding: z.unknown(),
  runBanks: z.array(bankReference).min(3).max(10), submitBank: bankReference,
  publications: z.record(z.string().min(1).max(180), z.unknown()),
}).strict();

/** One complete tuple; no authority, filesystem, SDK, credentials or cloud port.
 * Reviewed hashes establish data correspondence only. Source/provider provenance
 * and publication freshness must be checked independently before qualification. */
export async function buildRuntimePolicyCandidate(inputUtf8: string, pins: {
  inputMetadataHash: string; descriptorHash: string; profileHash: string;
  implementationRevision: string; nowMs: number;
}) {
  for (const value of [pins.inputMetadataHash, pins.descriptorHash, pins.profileHash, pins.implementationRevision]) hash.parse(value);
  instant.parse(pins.nowMs);
  if (Buffer.byteLength(inputUtf8) > 16777216) throw Error("CANDIDATE_INPUT_LIMIT");
  const raw: unknown = JSON.parse(inputUtf8);
  if (metadataHash(raw) !== pins.inputMetadataHash) throw Error("CANDIDATE_INPUT_PIN_MISMATCH");
  const input = inputSchema.parse(raw), descriptor = input.descriptor, profile = input.profile;
  const descriptorHash = metadataHash(descriptor), profileHash = vercelRunnerProfileHash(profile);
  if (descriptorHash !== pins.descriptorHash || profileHash !== pins.profileHash || descriptor.profileHash !== profileHash ||
      descriptor.implementationRevision !== pins.implementationRevision) throw Error("DRIVER_DESCRIPTOR_PIN_MISMATCH");
  if (profile.vcpus !== 2 || profile.providerMemoryMb !== 4096 || profile.region !== "sin1" ||
      profile.target.teamId !== "team_dtLGNjdUdVHnPLE22vOJlugW" || profile.target.projectId !== "prj_4AsB83CJcDdimYUe6aqieEoOWoIt")
    throw Error("RESOURCE_OR_TARGET_MISMATCH");
  if (descriptor.verifiedAtMs > pins.nowMs || descriptor.expiresAtMs <= pins.nowMs || descriptor.expiresAtMs <= descriptor.verifiedAtMs)
    throw Error("DESCRIPTOR_WINDOW_UNAVAILABLE");
  if (descriptor.interface === "json-solve-v1" ? descriptor.native !== undefined : !descriptor.native || !["javascript", "typescript"].includes(descriptor.language))
    throw Error("DESCRIPTOR_INTERFACE_MISMATCH");
  const binding = parseDsaReaderBinding(input.publicBinding), registry = getServerDsaPublicRegistry();
  const artifact = parseDsaPublicArtifact(await registry.artifacts.get(binding));
  if (binding.interface !== descriptor.interface || !(descriptor.language in artifact.starters) || input.runBanks.length !== artifact.examples.length)
    throw Error("INCOMPLETE_OR_UNSUPPORTED_TUPLE");
  const requiredPublications = new Map<string, string>();
  const publication = await resolveDsaPublication({ get: async path => {
    const value = input.publications[path];
    if (value !== undefined) requiredPublications.set(path, metadataHash(value));
    return value;
  } }, binding.slug, binding.revision, registry.registration);
  if (publication.state !== "PUBLISHED" || metadataHash(publication.pair.binding) !== metadataHash(binding)) throw Error("PUBLICATION_UNAVAILABLE");
  const publicationEvidenceDigest = dsaPublicationEvidenceDigest(publication.pair, publication.en, publication.vi);
  const banks = new Map<string, string>();
  const selections = [...input.runBanks.map((bank, ordinal) => ({ bank, mode: "run" as const, ordinal })),
    { bank: input.submitBank, mode: "submit" as const, ordinal: undefined }];
  const entries = selections.map(({ bank: reference, mode, ordinal }) => {
    const selection = dsaExecutionContextSchema.parse({ problemRevision: binding.revision, hashFormat: binding.hashFormat,
      publicArtifactHash: binding.publicArtifactHash, interface: binding.interface, language: descriptor.language, mode,
      ...(mode === "run" ? { publicExampleOrdinal: ordinal } : {}) });
    const bank = decodeDsaRuntimeBank(reference.record, reference.suiteDigest);
    if (binding.interface === "js-semantics-v1") {
      const native = parseNativeBank(bank); assertNativeBankSelection(native, selection);
      if (metadataHash(native) !== metadataHash(resolveNativeBank(selection))) throw Error("NATIVE_BANK_SOURCE_MISMATCH");
    } else {
      if (artifact.interface !== "json-solve-v1") throw Error("BANK_INTERFACE_MISMATCH");
      const projection = runnerInputProjection(bank);
      if (projection.problemRevision !== binding.revision || projection.comparison !== artifact.comparison ||
          projection.comparisonRevision !== JSON_COMPARISON_REVISION) throw Error("BANK_POLICY_MISMATCH");
      if (mode === "run") {
        const rows = z.object({ cases: z.array(z.object({ input: z.unknown(), expected: z.unknown() }).passthrough()) }).passthrough().parse(bank).cases;
        if (rows.length !== 1 || metadataHash({ input: rows[0]!.input, output: rows[0]!.expected }) !== metadataHash(artifact.examples[ordinal!]!))
          throw Error("RUN_EXAMPLE_MISMATCH");
      }
    }
    const recordHash = metadataHash(reference.record);
    if (banks.has(reference.suiteDigest) && banks.get(reference.suiteDigest) !== recordHash) throw Error("BANK_RECORD_COLLISION");
    banks.set(reference.suiteDigest, recordHash);
    // Qualification ID never depends on policyHash/registrationDigest: no hash cycle.
    const qualificationId = "dsa-" + metadataHash({ format: "feedcode-policy-candidate-id-v1", descriptorHash,
      publicBinding: binding, selection, suiteDigest: reference.suiteDigest, publicationEvidenceDigest });
    const policy = dsaFixedPolicySchema.parse({ format: "v2",
      binding: { problemRevision: binding.revision, testRevision: "sha256-" + reference.suiteDigest, runtimeRevision: descriptor.runtimeRevision },
      language: descriptor.language, interface: descriptor.interface, suiteDigest: reference.suiteDigest,
      comparison: artifact.interface === "json-solve-v1" ? artifact.comparison : "native-trace-v1",
      comparisonRevision: artifact.interface === "json-solve-v1" ? JSON_COMPARISON_REVISION : NATIVE_COMPARISON_REVISION,
      graderRevision: artifact.interface === "json-solve-v1" ? "json-grader-v1" : NATIVE_GRADER_REVISION,
      imageId: profile.imageDigest, entrypointHash: profile.entrypointHash, harnessHash: profile.harnessHash, protocolHash: profile.protocolHash,
      resourceProfileHash: profile.resourceProfileHash, preIoProfileHash: descriptor.preIoProfileHash, target: profile.target,
      qualificationId, qualificationRevision: descriptor.qualificationRevision, policyRevision: descriptorHash,
      verifiedAtMs: descriptor.verifiedAtMs, expiresAtMs: descriptor.expiresAtMs, worstCostMicroUsd: descriptor.worstCostMicroUsd,
      vercel: { sdkVersion: profile.sdkVersion, providerScopeHash: vercelProviderScopeHash(profile.target), profileHash,
        startProtocolHash: profile.startProtocolHash, memoryEnforcementRevision: profile.memoryEnforcementRevision, imageReference: profile.imageReference },
      ...(descriptor.native ? { native: descriptor.native } : {}),
      dsa: { selection, registrationDigest: "0".repeat(64), publicationEvidenceDigest },
    });
    const row = { format: "dsa-execution-registration-v1" as const, publicBinding: binding, exampleCount: artifact.examples.length, policy };
    policy.dsa.registrationDigest = dsaExecutionRegistrationDigest(row);
    return row;
  });
  buildDsaExecutionRegistration(entries, new Map([[binding.revision, artifact]]), registry.registration);
  return {
    format: "feedcode-runtime-policy-candidate-v1" as const, status: "DRAFT_NOT_QUALIFIED" as const,
    implementationIdentity: "EXTERNALLY_ASSERTED_NOT_VERIFIED" as const,
    implementationRevision: pins.implementationRevision, descriptorHash, profileHash, inputMetadataHash: pins.inputMetadataHash,
    entries, policyHashes: entries.map(row => ({ qualificationId: row.policy.qualificationId, policyHash: qualifiedDsaFixedPolicyHash(row.policy) })),
    bankReferences: [...banks].sort(([a], [b]) => a.localeCompare(b)).map(([suiteDigest, recordMetadataHash]) => ({ suiteDigest, recordMetadataHash })),
    publicationPreconditions: [...requiredPublications].sort(([a], [b]) => a.localeCompare(b)).map(([path, metadataSha256]) => ({ path, metadataSha256 })),
    remainingGates: ["COMPILED_SOURCE_VERIFICATION", "REVIEWED_DRIVER_DESCRIPTOR_PROVENANCE", "AUTHENTICATED_PUBLICATION_READBACK",
      "ACTUAL_CORRECTNESS_AND_PROVIDER_EVIDENCE", "INDEPENDENT_QUALIFICATION_PUBLICATION", "FINANCIAL_ADMISSION", "PRODUCTION_RUN_SUBMIT"],
  };
}
