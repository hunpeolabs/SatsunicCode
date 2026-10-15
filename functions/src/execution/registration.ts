import { createHash } from "node:crypto";
import { z } from "zod/v3";
import type { Firestore, Transaction } from "firebase-admin/firestore";
import { dsaExecutionContextSchema, assertDsaPublicExampleOrdinal, type DsaExecutionContext } from "../../../packages/contracts/src/execution";
import { parseDsaReaderBinding, parseDsaPublicArtifact, artifactHashInput, canonicalPublicJson,
  freezePublicData, type DsaReaderBinding } from "../../../packages/contracts/src/dsa-public";
import { dsaTransactionPort, resolveDsaPublication, dsaPublicationEvidenceDigest, type DsaRegistrationPort } from "../studio-dsa";
import { dsaResolvedIdentityPolicySchema, type DsaResolvedIdentityPolicy } from "./dsa-identity";
import { dsaFixedPolicySchema, metadataHash, type DsaFixedPolicy, type DeepReadonly } from "./proofs";

export type DsaExecutionRegistration = DeepReadonly<{ format: "dsa-execution-registration-v1";
  publicBinding: DsaReaderBinding; exampleCount: number; policy: DsaFixedPolicy }>;
export interface DsaExecutionRegistrationPort {
  lookup(selection: Readonly<DsaExecutionContext>): DsaExecutionRegistration | null;
}
const issuers = new WeakSet<object>();
const entrySchema = z.object({ format: z.literal("dsa-execution-registration-v1"), publicBinding: z.unknown(),
  exampleCount: z.number().int().min(3).max(10), policy: dsaFixedPolicySchema }).strict();
const key = (s: DsaExecutionContext) => canonicalPublicJson(dsaExecutionContextSchema.parse(s));
/** Identity only; authority comes from the separately supplied trusted registration and live operator records. */
export function dsaExecutionRegistrationDigest(raw: unknown): string {
  const e = entrySchema.parse(raw), binding = parseDsaReaderBinding(e.publicBinding);
  const { registrationDigest: _claimed, ...dsa } = e.policy.dsa;
  return metadataHash({ format: "dsa-execution-registration-v1", publicBinding: binding, exampleCount: e.exampleCount,
    policy: { ...e.policy, dsa } });
}
export function buildDsaExecutionRegistration(rawEntries: readonly unknown[], publicArtifacts: ReadonlyMap<string, unknown>,
  publicRegistration: DsaRegistrationPort): DsaExecutionRegistrationPort {
  if (!Array.isArray(rawEntries) || rawEntries.length > 36000 || publicArtifacts.size > 3600)
    throw Error("INVALID_EXECUTION_REGISTRATION");
  const rows = new Map<string, DsaExecutionRegistration>();
  for (const raw of rawEntries) {
    canonicalPublicJson(raw, 32768, 2048);
    const e = entrySchema.parse(raw), binding = parseDsaReaderBinding(e.publicBinding);
    const artifact = parseDsaPublicArtifact(publicArtifacts.get(binding.revision));
    const descriptor = publicRegistration.get(binding), selection = e.policy.dsa.selection;
    if (artifact.slug !== binding.slug || artifact.revision !== binding.revision || artifact.interface !== binding.interface ||
        createHash("sha256").update(artifactHashInput(artifact), "utf8").digest("hex") !== binding.publicArtifactHash ||
        canonicalPublicJson(descriptor.binding) !== canonicalPublicJson(binding) ||
        canonicalPublicJson(descriptor.title) !== canonicalPublicJson(artifact.title) || descriptor.difficulty !== artifact.difficulty ||
        !descriptor.languages.includes(selection.language) || !(selection.language in artifact.starters) ||
        e.exampleCount !== artifact.examples.length || selection.problemRevision !== binding.revision ||
        selection.hashFormat !== binding.hashFormat || selection.publicArtifactHash !== binding.publicArtifactHash ||
        selection.interface !== binding.interface || e.policy.dsa.registrationDigest !== dsaExecutionRegistrationDigest(e))
      throw Error("INVALID_EXECUTION_REGISTRATION");
    if (selection.mode === "run") assertDsaPublicExampleOrdinal(selection, e.exampleCount);
    const k = key(selection);
    if (rows.has(k)) throw Error("DUPLICATE_EXECUTION_REGISTRATION");
    rows.set(k, freezePublicData({ ...e, publicBinding: binding }));
  }
  const port = Object.freeze({ lookup(selection: Readonly<DsaExecutionContext>): DsaExecutionRegistration | null {
    return rows.get(key(selection)) ?? null;
  } });
  issuers.add(port); return port;
}
export type DsaRegistrationResolution = Readonly<{ kind: "AVAILABLE"; registration: DsaExecutionRegistration;
  resolved: DeepReadonly<DsaResolvedIdentityPolicy> }> | Readonly<{ kind: "UNAVAILABLE";
  reason: "UNSUPPORTED_BINDING" | "NOT_PUBLISHED" | "PUBLIC_RUN_FIXTURE_UNAVAILABLE" | "TEMPORARILY_UNAVAILABLE" }>;
export async function resolveDsaRegistrationInTransaction(tx: Transaction, db: Firestore,
  rawSelection: Readonly<DsaExecutionContext>, executions: DsaExecutionRegistrationPort,
  publications: DsaRegistrationPort): Promise<DsaRegistrationResolution> {
  const selection = dsaExecutionContextSchema.parse(rawSelection);
  if (!issuers.has(executions)) throw Error("UNTRUSTED_EXECUTION_REGISTRATION");
  const registration = executions.lookup(selection);
  if (!registration) return { kind: "UNAVAILABLE", reason: selection.mode === "run" ? "PUBLIC_RUN_FIXTURE_UNAVAILABLE" : "UNSUPPORTED_BINDING" };
  const binding = registration.publicBinding;
  // A new transaction-local Stage1 read port/memo on every callback, including retries. Never latest.
  const publication = await resolveDsaPublication(dsaTransactionPort(tx, db), binding.slug, binding.revision, publications);
  if (publication.state !== "PUBLISHED") return { kind: "UNAVAILABLE",
    reason: publication.state === "ABSENT" || publication.state === "UNKNOWN_REVISION" ? "NOT_PUBLISHED" : "TEMPORARILY_UNAVAILABLE" };
  if (canonicalPublicJson(publication.pair.binding) !== canonicalPublicJson(binding) ||
      dsaPublicationEvidenceDigest(publication.pair, publication.en, publication.vi) !== registration.policy.dsa.publicationEvidenceDigest)
    return { kind: "UNAVAILABLE", reason: "TEMPORARILY_UNAVAILABLE" };
  const p = registration.policy;
  return { kind: "AVAILABLE", registration, resolved: freezePublicData(dsaResolvedIdentityPolicySchema.parse({ selection,
    registrationDigest: p.dsa.registrationDigest, publicationEvidenceDigest: p.dsa.publicationEvidenceDigest,
    testRevision: p.binding.testRevision, runtimeRevision: p.binding.runtimeRevision })) };
}
