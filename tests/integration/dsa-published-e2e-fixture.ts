/** LOCAL TEST FIXTURE ONLY. No real SDK, source evaluation, credentials or production writes.
 * Synthetic qualification/cost records are never exported as provider evidence. */
import { createHash, randomUUID } from "node:crypto";
import type { Firestore } from "firebase-admin/firestore";
import { ExecutionCoordinator } from "../../functions/src/execution/coordinator";
import { ExecutionController, type ConfiguredExecutionProvider } from "../../functions/src/execution/controller";
import { ProofAuthority, metadataHash, qualifiedDsaFixedPolicyHash, dsaFixedPolicySchema,
  receiptSchema, outcomeSchema, costSchema,  type DsaProofVerifierPort, type VerifiedOutcomeArtifact } from "../../functions/src/execution/proofs";
import { buildDsaExecutionRegistration, dsaExecutionRegistrationDigest } from "../../functions/src/execution/registration";
import { dsaExecutionContext } from "../../functions/src/execution/dsa-identity";
import { dsaPublicationEvidenceDigest, type DsaRegistrationPort } from "../../functions/src/studio-dsa";
import { dsaPublicationPair, studioDsaPublication } from "../../packages/domain/src/studio-dsa";
import { parseDsaPublicArtifact, artifactHashInput } from "../../packages/contracts/src/dsa-public";
import { dsaExecutionInputSchema } from "../../packages/contracts/src/execution";
import { fixtureBankDigest } from "../../functions/src/execution/json-grader";
import { budgetDispatchId } from "../../functions/src/execution/budget";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { createDsaExecutionApi } from "../../functions/src/execution/api";
import { createPublishedDsaReader } from "../../functions/src/execution/published-reader";
import { createDsaVersionedHandlers } from "../../functions/src/execution/versioned-handlers";
import { createRunSubmitWorker } from "../../functions/src/execution/run-submit-worker";

export async function createPublishedDsaE2eFixture(db: Firestore, projectId: string, clock: () => number = Date.now,
  options: Readonly<{initializeSeed?: boolean; baselineAtMs?: number}> = {}) {
  if (!/^127\.0\.0\.1:([1-9][0-9]{3,4})$/.test(process.env.FIRESTORE_EMULATOR_HOST ?? "") ||
      process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8080" ||
      !/^demo-dsa-(ui|api)-[a-z0-9-]{1,30}$/.test(projectId) || process.env.FUNCTIONS_EMULATOR !== "true")
    throw Error("DEDICATED_DEMO_EMULATOR_REQUIRED");
  db.settings({host:process.env.FIRESTORE_EMULATOR_HOST,ssl:false,projectId});
const at = options.baselineAtMs ?? clock(), sha = (c = "a") => c.repeat(64);
if (!Number.isSafeInteger(at) || at <= 0 || at > clock() || clock()-at >= 3600000) throw Error("INVALID_FIXTURE_BASELINE");
// Derive every synthetic ledger record from the same validated baseline.
// Production month/expiry checks still reject stale authority after rollover.
const billingMonth = new Date(at).toISOString().slice(0, 7);
const artifact = parseDsaPublicArtifact({ slug: "synthetic-dsa", revision: "dsa-001-v1", interface: "json-solve-v1",
  title: { en: "Synthetic test", vi: "Kiểm thử giả lập" }, topic: "Arrays", difficulty: "Easy", comparison: "exact-json-v1",
  statement: { en: "Data-only fixture.", vi: "Dữ liệu kiểm thử." }, constraints: { en: "Bounded fixture.", vi: "Dữ liệu giới hạn." },
  examples: [{ input: [], output: false }, { input: [1], output: false }, { input: [1, 1], output: true }],
  hints: [{ en: "Inert.", vi: "Không thực thi." }], solution: { en: "Synthetic explanation.", vi: "Giải thích giả lập." },
  starters: { python: "inert", javascript: "inert", typescript: "inert", java: "inert" },
  authorship: "INDEPENDENT_DRAFT_REVIEW_REQUIRED", gradingAvailable: false });
const publicBinding = { slug: artifact.slug, revision: artifact.revision, interface: artifact.interface,
  hashFormat: "dsa-public-artifact-v1" as const, publicArtifactHash: createHash("sha256").update(artifactHashInput(artifact)).digest("hex") };
const publications: DsaRegistrationPort = { get(binding) {
  if (metadataHash(binding) !== metadataHash(publicBinding)) throw Error("UNREGISTERED_DSA_BINDING");
  return { binding, title: artifact.title, difficulty: "Easy", languages: ["python", "javascript", "typescript", "java"] };
} };
const pair = dsaPublicationPair.parse({ format: "dsa-publication-pair-v1", binding: publicBinding,
  versions: { en: "api-en--1", vi: "api-vi--1" }, publishedAtMs: at });
const publication = (locale: "en" | "vi") => studioDsaPublication.parse({ id: `api-${locale}`, revision: 1, publishedAtMs: at, dependencies: [],
  input: { format: "studio-dsa-bound-v1", kind: "challenge", track: "dsa", slug: artifact.slug, locale,
    binding: publicBinding, title: artifact.title[locale], difficulty: "Easy", rights: "Synthetic rights", outcome: "Synthetic learning outcome", relatedIds: [] } });
const publicationDigest = dsaPublicationEvidenceDigest(pair, publication("en"), publication("vi"));
const bank = { format: "dsa-json-bank-v1", problemRevision: artifact.revision, comparison: "exact-json-v1", comparisonRevision: JSON_COMPARISON_REVISION,
  cases: [{ caseId: "case-0001", input: [], expected: false }] };
function request(mode: "run" | "submit" = "submit", requestId = randomUUID()) {
  return dsaExecutionInputSchema.parse({ schemaVersion: "dsa-execution-v1", problemRevision: artifact.revision,
    hashFormat: publicBinding.hashFormat, publicArtifactHash: publicBinding.publicArtifactHash, interface: artifact.interface,
    language: "python", mode, requestId, source: "INERT. No source evaluation.", ...(mode === "run" ? { publicExampleOrdinal: 0 } : {}) });
}
function entry(mode: "run" | "submit" = "submit") {
  const policy = dsaFixedPolicySchema.parse({ format: "v2", binding: { problemRevision: artifact.revision,
    testRevision: "sha256-" + fixtureBankDigest(bank), runtimeRevision: "python-synthetic-v1" }, language: "python", interface: "json-solve-v1",
    suiteDigest: fixtureBankDigest(bank), comparison: "exact-json-v1", comparisonRevision: JSON_COMPARISON_REVISION,
    graderRevision: "json-grader-v1", imageId: "synthetic-image", entrypointHash: sha(), harnessHash: sha("b"), protocolHash: sha("c"),
    resourceProfileHash: sha("d"), preIoProfileHash: sha("e"), target: { workspace: "hunpeo97", environment: "main", app: "synthetic-api", productionProject: "satsuniccode" },
    qualificationId: `synthetic-${mode}`, qualificationRevision: 1, policyRevision: sha(mode === "run" ? "b" : "f"),
    verifiedAtMs: at - 1000, expiresAtMs: at + 3600000, worstCostMicroUsd: 1000,
    dsa: { selection: dsaExecutionContext(request(mode)), registrationDigest: sha("0"), publicationEvidenceDigest: publicationDigest } });
  const row = { format: "dsa-execution-registration-v1" as const, publicBinding, exampleCount: 3, policy };
  policy.dsa.registrationDigest = dsaExecutionRegistrationDigest(row); return row;
}
function testPorts(clock: () => number) {
  let enabled = true, providerCalls = 0;
  const readiness = (hash: string, time: number) => enabled ? { kind: "READY" as const, implementationRevision: sha("1"),
    policyHash: hash, observedAtMs: time, expiresAtMs: time + 1000 } : { kind: "UNAVAILABLE" as const };
  const fail = async (): Promise<never> => { throw Error("LEGACY_PORT_MUST_NOT_RUN"); };
  const verifier: DsaProofVerifierPort = { implementationRevision: sha("1"), dsaReadiness: readiness,
    receipt: fail, outcome: fail, finalCost: fail, receiptDsa: async raw => receiptSchema.parse(raw),
    outcomeDsa: async raw => { const a = raw as VerifiedOutcomeArtifact; return { metadata: outcomeSchema.parse(a.metadata), ...(a.outputs ? { outputs: a.outputs } : {}) }; },
    finalCostDsa: async raw => costSchema.parse(raw) };
  const provider: ConfiguredExecutionProvider = { available: true, implementationRevision: sha("1"), dsaReadiness: readiness,
    createOnce: fail, readKnown: fail, readDsaKnown: async () => ({}), createDsaOnce: async ({ attempt }) => { providerCalls++;
      return { format: "v1", attemptId: attempt.attemptId, dispatchId: attempt.dispatchId, target: attempt.policy.target,
        imageId: attempt.policy.imageId, providerId: `sb-synthetic-${attempt.dispatchId.slice(0,16)}`, responseIdentityHash: sha(), evidence: evidence(clock()) }; } };
  return { verifier, provider, disable() { enabled = false; }, calls: () => providerCalls };
}
function evidence(now: number) { return { verifier: "synthetic-only", verifiedAtMs: now, evidenceHash: sha(), evidenceRef: "test/inert" }; }
function seedData() {
  const rows = [entry("run"), entry("submit")];
  const values = new Map<string, unknown>([
    [`publicDsaBindings/${artifact.slug}--${artifact.revision}`, pair], ["publicStudioVersions/api-en--1", publication("en")], ["publicStudioVersions/api-vi--1", publication("vi")],
    ["executionBudgetAuthority/runner-main", { workspace: "hunpeo97", environment: "main", enabled: true, revision: sha(), billingMonth, verifiedAtMs: at - 1000,
      expiresAtMs: at + 3600000, totalUsageLimitMicroUsd: 42000000, netSpendLimitMicroUsd: 12000000, ledgerLimitMicroUsd: 42000000, untrackedUsageMicroUsd: 0 }],
    [`executionBudgetMonths/${billingMonth}`, { month: billingMonth, heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: sha() }],
    ["executionAdmissionControl/runner-main", { format: "v1", revision: 1, enabled: true, overrunLatched: false }],
    ["executionLiabilities/runner-main", { format: "v1", generationHash: sha(), revision: 1, openByOriginMonth: {}, allocationReviewRevision: 0 }],
    ["executionLiabilityAuthority/runner-main", { format: "v1", generationHash: sha(), coveredBillingMonth: billingMonth, coverage: "COMPLETE", externalUnknownResolved: true,
      externalEvidenceHash: sha(), clearedAllocationReviewRevision: 0, budgetAuthorityRevision: sha(), periodExpenseEvidenceHash: sha(), verifiedAtMs: at - 1000, expiresAtMs: at + 3600000 }],
    ["executionResultIntegrity/current", { format: "v1", revision: 1, mode: "OPEN" }],
  ]);
  for (const row of rows) { const p = row.policy; values.set(`executionQualifications/${p.qualificationId}`, {
    format: "v1", revision: 1, status: "QUALIFIED", policyHash: qualifiedDsaFixedPolicyHash(p), suiteDigest: p.suiteDigest,
    comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision, runtimeRevision: p.binding.runtimeRevision, imageId: p.imageId,
    harnessHash: p.harnessHash, protocolHash: p.protocolHash, dispatchFromMs: at - 1000, dispatchUntilMs: at + 3600000 }); }
  return { rows, values, executions: buildDsaExecutionRegistration(rows, new Map([[artifact.revision, artifact]]), publications) };
}
function outputArtifact(a: import("../../functions/src/execution/proofs").DsaDispatchAttempt, text = "false"): VerifiedOutcomeArtifact {
  const stdout = new TextEncoder().encode(text), outputs = [{ caseId: "case-0001", exitCode: 0, stdout }];
  const diagnosticDigest = createHash("sha256").update("").digest("hex");
  return { metadata: { format: "v1", kind: "COMPLETE_CASE_BUNDLE", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, providerId: `sb-synthetic-${a.dispatchId.slice(0,16)}`, harnessHash: a.policy.harnessHash,
    protocolHash: a.policy.protocolHash, artifactRef: "test/inert-bundle", diagnosticDigest, diagnosticByteLength: 0,
    rawByteLength: stdout.byteLength, caseCount: 1, byteDigest: metadataHash({ cases: outputs.map(o => [o.caseId, o.exitCode,
      createHash("sha256").update(o.stdout).digest("hex")]), diagnosticDigest, diagnosticByteLength: 0 }), evidence: evidence(clock()) }, outputs };
}
function finalCost(a: import("../../functions/src/execution/proofs").DsaDispatchAttempt, kind: "CREATED_FINAL" | "NOT_CREATED_FINAL" = "CREATED_FINAL") {
  return costSchema.parse({ format: "v1", origin: "PROVIDER_FINAL", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, ...(kind === "CREATED_FINAL" ? { providerId: `sb-synthetic-${a.dispatchId.slice(0,16)}` } : {}),
    originalMonth: a.originMonth, kind, actualGrossMicroUsd: kind === "CREATED_FINAL" ? 1000 : 0,
    currency: "USD", finality: "AUTHORITATIVE_FINAL", allocationPeriods: [a.originMonth], allocationEvidenceHash: sha(), evidence: evidence(clock()) });
}

  const seed = seedData(), ports = testPorts(clock), delivered = new Set<string>();
  const configured = new Map<string, "accepted" | "wrong">();
  let deliveries = 0, reads = 0;
  let lastRead = "NOT_OBSERVED";
  ports.provider.readDsaKnown = async ({attempt}) => {
    reads++;
    if (!delivered.has(attempt.dispatchId)) {lastRead="INPUT_NOT_DELIVERED"; return {};}
    lastRead="CONSTRUCTING_OUTCOME";
    const outcome = outputArtifact(attempt, configured.get(attempt.requestId) === "wrong" ? "true" : "false");
    lastRead="CONSTRUCTING_COST";
    const cost=finalCost(attempt); lastRead="RETURNED_ARTIFACTS";
    return {outcome,finalCost:cost};
  };
  const proofs = new ProofAuthority(ports.verifier, ports.verifier);
  const dependencies = { executions: seed.executions, publications, provider: ports.provider, limits: { daily: 100, concurrent: 20 } };
  const coordinator = new ExecutionCoordinator(db, clock, proofs, new Set(), dependencies);
  const controller = new ExecutionController(coordinator, proofs, ports.provider, clock);
  const reader = createPublishedDsaReader({ source: {async get(path) {
    const snapshot = await db.doc(path).get(); return snapshot.exists ? snapshot.data() : undefined;
  }}, registration: publications, artifacts: {async get(binding) {
    publications.get(binding); return artifact;
  }}, digest: async bytes => createHash("sha256").update(bytes).digest("hex") });
  const api = createDsaExecutionApi({ db, clock, ...dependencies, verifier: ports.verifier, dsaVerifier: ports.verifier });
  const handlers = createDsaVersionedHandlers({ reader, api });
  seed.values.set(`publicDsaBindings/${artifact.slug}`, {format:"dsa-publication-pointer-v1",slug:artifact.slug,
    pairKey:`${artifact.slug}--${artifact.revision}`,binding:publicBinding,promotionRevision:1,promotedAtMs:at});
  if (options.initializeSeed !== false) {
    // Match the publication promotion aliases; seed only with the initial fixture.
    for (const locale of ["en", "vi"] as const) {
      seed.values.set(`publicStudioContent/challenge--${artifact.slug}--${locale}`,
        { ...publication(locale), kind: "challenge", locale });
    }
    const batch=db.batch(); for(const [path,value] of seed.values) batch.set(db.doc(path),value as Record<string,unknown>);
    await batch.commit();
  }
  const worker=createRunSubmitWorker(db,coordinator,controller,{async deliverOnce({binding,raw}) {
    const payload=JSON.parse(raw);
    if(payload.format!=="feedcode-json-input-v1" || "expected" in payload || "policy" in payload)throw Error("INVALID_SYNTHETIC_INPUT");
    deliveries++; delivered.add(binding.dispatchId);
  }},async()=>bank,clock,async()=>{throw Error("SYNTHETIC_READBACK_NOT_COMPLETE");});
  return Object.freeze({handlers,artifact,publicBinding,
    configureOutcome(requestId:string,outcome:"accepted"|"wrong") {
      if(!/^[a-f0-9-]{36}$/.test(requestId))throw Error("INVALID_TEST_REQUEST"); configured.set(requestId,outcome);
    },
    drainOwnedJob(ownerUid:string,requestId:string) { return worker(budgetDispatchId({ownerUid,requestId})); },
    diagnostic:()=>({reads,lastRead}),
    counters:()=>({syntheticCreates:ports.calls(),syntheticInputDeliveries:deliveries,realPaidCalls:0}),
    scope:"DEMO_FIRESTORE_SYNTHETIC_PROVIDER_NO_LEARNER_EXECUTION" as const,
  });
}
