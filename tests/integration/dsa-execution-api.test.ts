import { createHash, randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { Firestore, DocumentReference } from "firebase-admin/firestore";
import { consumeDsaReadRate } from "../../functions/src/execution/api";
import { ExecutionCoordinator } from "../../functions/src/execution/coordinator";
import { ExecutionController, captureExecutionProvider, type ConfiguredExecutionProvider } from "../../functions/src/execution/controller";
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
import { initializeApp, deleteApp, type App } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
const at = Date.UTC(2026, 9, 13, 12), owner = "api-synthetic-owner", sha = (c = "a") => c.repeat(64);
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
    verifiedAtMs: at - 1000, expiresAtMs: at + 60000, worstCostMicroUsd: 1000,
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
        imageId: attempt.policy.imageId, providerId: "sb-synthetic123", responseIdentityHash: sha(), evidence: evidence(clock()) }; } };
  return { verifier, provider, disable() { enabled = false; }, calls: () => providerCalls };
}
function evidence(now: number) { return { verifier: "synthetic-only", verifiedAtMs: now, evidenceHash: sha(), evidenceRef: "test/inert" }; }
function seedData() {
  const rows = [entry("run"), entry("submit")];
  const values = new Map<string, unknown>([
    [`publicDsaBindings/${artifact.slug}--${artifact.revision}`, pair], ["publicStudioVersions/api-en--1", publication("en")], ["publicStudioVersions/api-vi--1", publication("vi")],
    ["executionBudgetAuthority/runner-main", { workspace: "hunpeo97", environment: "main", enabled: true, revision: sha(), billingMonth: "2026-10", verifiedAtMs: at - 1000,
      expiresAtMs: at + 60000, totalUsageLimitMicroUsd: 42000000, netSpendLimitMicroUsd: 12000000, ledgerLimitMicroUsd: 42000000, untrackedUsageMicroUsd: 0 }],
    ["executionBudgetMonths/2026-10", { month: "2026-10", heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: sha() }],
    ["executionAdmissionControl/runner-main", { format: "v1", revision: 1, enabled: true, overrunLatched: false }],
    ["executionLiabilities/runner-main", { format: "v1", generationHash: sha(), revision: 1, openByOriginMonth: {}, allocationReviewRevision: 0 }],
    ["executionLiabilityAuthority/runner-main", { format: "v1", generationHash: sha(), coveredBillingMonth: "2026-10", coverage: "COMPLETE", externalUnknownResolved: true,
      externalEvidenceHash: sha(), clearedAllocationReviewRevision: 0, budgetAuthorityRevision: sha(), periodExpenseEvidenceHash: sha(), verifiedAtMs: at - 1000, expiresAtMs: at + 60000 }],
    ["executionResultIntegrity/current", { format: "v1", revision: 1, mode: "OPEN" }],
  ]);
  for (const row of rows) { const p = row.policy; values.set(`executionQualifications/${p.qualificationId}`, {
    format: "v1", revision: 1, status: "QUALIFIED", policyHash: qualifiedDsaFixedPolicyHash(p), suiteDigest: p.suiteDigest,
    comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision, runtimeRevision: p.binding.runtimeRevision, imageId: p.imageId,
    harnessHash: p.harnessHash, protocolHash: p.protocolHash, dispatchFromMs: at - 1000, dispatchUntilMs: at + 60000 }); }
  return { rows, values, executions: buildDsaExecutionRegistration(rows, new Map([[artifact.revision, artifact]]), publications) };
}
function outputArtifact(a: import("../../functions/src/execution/proofs").DsaDispatchAttempt, text = "false"): VerifiedOutcomeArtifact {
  const stdout = new TextEncoder().encode(text), outputs = [{ caseId: "case-0001", exitCode: 0, stdout }];
  const diagnosticDigest = createHash("sha256").update("").digest("hex");
  return { metadata: { format: "v1", kind: "COMPLETE_CASE_BUNDLE", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, providerId: "sb-synthetic123", harnessHash: a.policy.harnessHash,
    protocolHash: a.policy.protocolHash, artifactRef: "test/inert-bundle", diagnosticDigest, diagnosticByteLength: 0,
    rawByteLength: stdout.byteLength, caseCount: 1, byteDigest: metadataHash({ cases: outputs.map(o => [o.caseId, o.exitCode,
      createHash("sha256").update(o.stdout).digest("hex")]), diagnosticDigest, diagnosticByteLength: 0 }), evidence: evidence(at) }, outputs };
}
function finalCost(a: import("../../functions/src/execution/proofs").DsaDispatchAttempt, kind: "CREATED_FINAL" | "NOT_CREATED_FINAL" = "CREATED_FINAL") {
  return costSchema.parse({ format: "v1", origin: "PROVIDER_FINAL", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, ...(kind === "CREATED_FINAL" ? { providerId: "sb-synthetic123" } : {}),
    originalMonth: a.originMonth, kind, actualGrossMicroUsd: kind === "CREATED_FINAL" ? 1000 : 0,
    currency: "USD", finality: "AUTHORITATIVE_FINAL", allocationPeriods: [a.originMonth], allocationEvidenceHash: sha(), evidence: evidence(at) });
}
// This guard does not allocate a port/lease. The operator must supply a dedicated, isolated demo emulator.
const endpoint = process.env.DSA_EXECUTION_API_EMULATOR_HOST, projectId = process.env.DSA_EXECUTION_API_DEMO_PROJECT;
const matched = endpoint?.match(/^(127\.0\.0\.1|\[::1\]|(?:\d{1,3}\.){3}\d{1,3}):([1-9]\d{0,4})$/);
const host = matched?.[1], port = Number(matched?.[2]), pieces = host?.split("."), octets = pieces?.map(Number);
const privateV4 = octets?.length === 4 && octets.every((n, i) => n >= 0 && n <= 255 && String(n) === pieces?.[i]) &&
  (octets[0] === 10 || (octets[0] === 192 && octets[1] === 168) || (octets[0] === 172 && octets[1]! >= 16 && octets[1]! <= 31));
if (!matched || port > 65535 || port === 8080 || !(host === "127.0.0.1" || host === "[::1]" || privateV4) ||
    process.env.FIRESTORE_EMULATOR_HOST !== endpoint || !/^demo-dsa-api-[a-z0-9-]{1,30}$/.test(projectId ?? ""))
  throw Error("Explicit allocated isolated demo DSA API emulator required; shared8080/production forbidden");
let app: App, db: Firestore, now: number, seed: ReturnType<typeof seedData>, ports: ReturnType<typeof testPorts>,
  proofs: ProofAuthority, coordinator: ExecutionCoordinator, controller: ExecutionController, allocated: Map<string, DocumentReference>;
function keep(path: string) { const ref = db.doc(path); allocated.set(path, ref); return ref; }
function input(mode: "run" | "submit" = "submit") {
  const i = request(mode), id = budgetDispatchId({ ownerUid: owner, requestId: i.requestId });
  for (const path of [`executionOwners/${owner}`, `executionOwners/${owner}/days/2026-10-13`, `executionApiRates/${owner}`,
    `executionOwners/${owner}/jobs/${i.requestId}`, `executionPayloads/${id}`, `executionBudgetDispatches/${id}`, `executionAttempts/${id}`,
    `executionResults/${id}`, `executionDispatchQueue/${id}`, `executionInputDeliveries/${id}`, `executionCancelIntents/${id}`, `executionReadLeases/${id}`, `executionLocalFences/${id}`, `executionCostIncidents/${id}`,
    `users/${owner}/submissions/${i.requestId}`, `users/${owner}/verifiedProgress/${artifact.revision}`]) keep(path);
  return i;
}
function keepHandle(h: import("../../functions/src/execution/proofs").ProofHandle) {
  const proof = proofs.read(h); keep(`executionProofs/${metadataHash({ kind: proof.kind, data: proof.data })}`); return h;
}
async function allValues() {
  return Promise.all([...allocated].map(async ([path, ref]) => [path, (await ref.get()).data()]));
}
async function prepared(i = input()) { const p = await coordinator.prepareDsa(owner, i); if (p.kind !== "CREATED") throw Error("EXPECTED_CREATED"); return { i, p }; }
async function dispatched(i = input()) {
  const p = await prepared(i), permit = await coordinator.claimDsaQualified(p.p.creation); if (!permit) throw Error("EXPECTED_PERMIT");
  // Exact synthetic receipt path is known before dispatch; no collection scan is needed for cleanup.
  const snapshot = await coordinator.inspectOwned(owner, i.requestId);
  const receipt = await proofs.verifyDsaReceipt({ format: "v1", attemptId: snapshot.attempt.attemptId, dispatchId: snapshot.attempt.dispatchId,
    target: snapshot.attempt.policy.target, imageId: snapshot.attempt.policy.imageId, providerId: "sb-synthetic123", responseIdentityHash: sha(), evidence: evidence(now) },
    snapshot.attempt.format === "v2" ? snapshot.attempt : (() => { throw Error("EXPECTED_V2"); })()); keepHandle(receipt);
  await controller.dispatch(permit); return { ...p, permit };
}
beforeEach(async () => {
  app = initializeApp({ projectId }, `dsa-api-${randomUUID()}`); db = getFirestore(app); allocated = new Map(); now = at;
  seed = seedData(); ports = testPorts(() => now); proofs = new ProofAuthority(ports.verifier, ports.verifier);
  coordinator = new ExecutionCoordinator(db, () => now, proofs, new Set(), { executions: seed.executions, publications,
    provider: captureExecutionProvider(ports.provider), limits: { daily: 100, concurrent: 20 } });
  controller = new ExecutionController(coordinator, proofs, ports.provider, () => now);
  const batch = db.batch(); for (const [path, value] of seed.values) batch.set(keep(path), value as Record<string, unknown>); await batch.commit();
});
afterEach(async () => {
  if (db) {
    const refs = [...allocated.values()]; for (let i = 0; i < refs.length; i += 400) { const batch = db.batch();
      for (const ref of refs.slice(i, i + 400)) batch.delete(ref); await batch.commit(); }
  }
  if (app) await deleteApp(app);
});
describe("DSA API actual Firestore atomicity with inert synthetic trusted ports only", () => {
  it("expiry recovery releases an unclaimed reservation exactly once under concurrent delivery", async () => {
    const { i } = await prepared(), id = budgetDispatchId({ ownerUid: owner, requestId: i.requestId });
    const before = await allValues();
    await expect(coordinator.expireDsaScheduled(id)).rejects.toThrow("DISPATCH_QUEUE_NOT_EXPIRED");
    expect(await allValues()).toEqual(before);
    now += 30000;
    const results = await Promise.all(Array.from({ length: 8 }, () => coordinator.expireDsaScheduled(id)));
    expect(results.every(r => r.kind === "CANCELLED")).toBe(true);
    expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(0);
    expect((await db.doc(`executionOwners/${owner}`).get()).data()?.active).toBe(0);
    expect((await coordinator.readDsaJob(owner, { requestId: i.requestId }))).toMatchObject({ job: { state: "CANCELLED" } });
    expect(ports.calls()).toBe(0);
  });
  it("expiry recovery cannot release a consumed attempt during concurrent observers", async () => {
    const { i } = await dispatched(), id = budgetDispatchId({ ownerUid: owner, requestId: i.requestId });
    now += 30000;
    const before = await allValues();
    const results = await Promise.all(Array.from({ length: 8 }, () => coordinator.expireDsaScheduled(id)));
    expect(results.every(r => r.kind === "NOT_CANCELLABLE")).toBe(true);
    expect(await allValues()).toEqual(before);
    expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(1000);
    expect(ports.calls()).toBe(1);
  });
  it("concurrent expiry releases one unclaimed reservation once and never creates a provider job", async () => {
    const { i } = await prepared(), id = budgetDispatchId({ ownerUid: owner, requestId: i.requestId });
    const before = await allValues();
    await expect(coordinator.expireDsaScheduled(id)).rejects.toThrow("NOT_EXPIRED");
    expect(await allValues()).toEqual(before);
    now += 30000;
    const results = await Promise.all(Array.from({ length: 8 }, () => coordinator.expireDsaScheduled(id)));
    expect(results.every(r => r.kind === "CANCELLED")).toBe(true);
    const observed = await coordinator.readDsaJob(owner, { requestId: i.requestId });
    expect(observed.kind === "FOUND" && observed.job.state).toBe("CANCELLED");
    expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(0);
    const settled = await allValues();
    expect((await coordinator.expireDsaScheduled(id)).kind).toBe("CANCELLED");
    expect(await allValues()).toEqual(settled);
    expect(ports.calls()).toBe(0);
  });
  it("expiry cannot cancel or release a claimed attempt after its queue deadline", async () => {
    const { i } = await dispatched(), id = budgetDispatchId({ ownerUid: owner, requestId: i.requestId });
    now += 30000;
    const before = await allValues();
    expect((await coordinator.expireDsaScheduled(id)).kind).toBe("NOT_CANCELLABLE");
    expect(await allValues()).toEqual(before);
    expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(1000);
    expect(ports.calls()).toBe(1);
  });
  it("concurrent input consumption grants exactly one delivery and preserves full hold", async () => {
    const {i}=await dispatched();const snapshot=await coordinator.inspectOwned(owner,i.requestId);
    if(snapshot.attempt.format!=="v2") throw Error("EXPECTED_V2");
    const a=snapshot.attempt;
    const receipt=keepHandle(await proofs.verifyDsaReceipt({format:"v1",attemptId:a.attemptId,dispatchId:a.dispatchId,
      target:a.policy.target,imageId:a.policy.imageId,providerId:"sb-synthetic123",responseIdentityHash:sha(),evidence:evidence(now)},a));
    const prepared=await coordinator.prepareInputDelivery(owner,i.requestId,receipt,bank);
    const ids=Array.from({length:8},()=>randomUUID());
    const results=await Promise.allSettled(ids.map(id=>coordinator.consumeInput(owner,i.requestId,prepared.record.inputDigest,id)));
    expect(results.filter(r=>r.status==='fulfilled')).toHaveLength(1);
    const winner=results.findIndex(r=>r.status==='fulfilled');
    for(const r of results)if(r.status==='rejected')expect(r.reason.message).toBe('INPUT_DELIVERY_ALREADY_CONSUMED');
    expect((await coordinator.observeInputDelivery(owner,i.requestId)).consumptionId).toBe(ids[winner]);
    await expect(coordinator.acknowledgeInput(owner,i.requestId,randomUUID(),true)).rejects.toThrow('OWNER_MISMATCH');
    await coordinator.acknowledgeInput(owner,i.requestId,ids[winner]!,false);
    expect((await coordinator.observeInputDelivery(owner,i.requestId)).state).toBe('UNKNOWN');
    expect((await coordinator.inspectOwned(owner,i.requestId)).money).toEqual(snapshot.money);
    expect((await db.doc('executionBudgetMonths/2026-10').get()).data()?.heldMicroUsd).toBe(1000);
  });
  it("duplicate durable queue deliveries can claim one initial provider attempt only", async () => {
    const { i } = await prepared(), id = budgetDispatchId({ ownerUid: owner, requestId: i.requestId });
    const claims = await Promise.all(Array.from({ length: 8 }, () => coordinator.claimDsaScheduled(id)));
    const winners = claims.filter(p => p !== null); expect(winners).toHaveLength(1);
    await controller.dispatch(winners[0]!); expect(ports.calls()).toBe(1);
    expect(await coordinator.claimDsaScheduled(id)).toBeNull();
  });
  it("concurrent same UUID gives exactly one committed creator and one financial/daily reservation", async () => {
    const i = input(), responses = await Promise.all(Array.from({ length: 8 }, () => coordinator.prepareDsa(owner, i)));
    expect(responses.filter(p => p.kind === "CREATED")).toHaveLength(1); expect(responses.filter(p => p.kind === "REPLAY")).toHaveLength(7);
    expect((await keep(`executionOwners/${owner}`).get()).data()?.active).toBe(1);
    expect((await keep(`executionOwners/${owner}/days/2026-10-13`).get()).data()?.count).toBe(1);
    expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(1000); expect(ports.calls()).toBe(0);
  });
  it("claim versus duplicate cancellation has one joint winner and never partially releases money/quota", async () => {
    const { i, p } = await prepared();
    const [claim, ...cancels] = await Promise.all([coordinator.claimDsaQualified(p.creation),
      coordinator.cancelDsaPrepared(owner, { requestId: i.requestId }), coordinator.cancelDsaPrepared(owner, { requestId: i.requestId })]);
    const job = await coordinator.readDsaJob(owner, { requestId: i.requestId }); if (job.kind !== "FOUND") throw Error("EXPECTED_FOUND");
    const money = (await db.doc(`executionBudgetDispatches/${budgetDispatchId({ ownerUid: owner, requestId: i.requestId })}`).get()).data();
    if (job.job.state === "CANCELLED") { expect(claim).toBeNull(); expect(money?.state).toBe("CANCELLED");
      expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(0); }
    else { expect(job.job.state).toBe("DISPATCHING"); expect(claim).not.toBeNull(); expect(money?.state).toBe("DISPATCHING");
      expect(cancels.every(c => c && "kind" in c && c.kind === "NOT_CANCELLABLE")).toBe(true); }
    expect((await db.doc(`executionOwners/${owner}/days/2026-10-13`).get()).data()?.count).toBe(1); expect(ports.calls()).toBe(0);
  });
  it("combined read-rate transaction admits exactly60 of61 parallel observations", async () => {
    keep(`executionApiRates/${owner}`);
    const slots = Array.from({ length: 60 }, (_, i) => keep(`executionApiRates/${owner}/slots/${i}`));
    const outcomes = await Promise.allSettled(Array.from({ length: 61 }, () => consumeDsaReadRate(db, owner, () => now)));
    expect(outcomes.filter(r => r.status === "fulfilled")).toHaveLength(60); expect(outcomes.filter(r => r.status === "rejected")).toHaveLength(1);
    expect((outcomes.find(r => r.status === "rejected") as PromiseRejectedResult).reason.message).toBe("READ_RATE_EXCEEDED");
    const current = await Promise.all(slots.map(r => r.get()));
    expect(current.filter(r => r.data()?.windowStartMs === at)).toHaveLength(60);
    now += 60000; await consumeDsaReadRate(db, owner, () => now);
    const next = await Promise.all(slots.map(r => r.get()));
    expect(next.filter(r => r.data()?.windowStartMs === now)).toHaveLength(1);
  });
  it("active legacy rate records fail closed during rolling deployment, then expire", async () => {
    const ref = keep(`executionApiRates/${owner}`);
    for (let i = 0; i < 60; i++) keep(`executionApiRates/${owner}/slots/${i}`);
    await ref.set({ format: "v1", windowStartMs: now, count: 1, lastAtMs: now });
    await expect(consumeDsaReadRate(db, owner, () => now)).rejects.toThrow("READ_RATE_EXCEEDED");
    now += 60000; await expect(consumeDsaReadRate(db, owner, () => now)).resolves.toBeUndefined();
  });
  it("fresh transaction retry after authority revocation commits no new reservation", async () => {
    const i = input(); let first = true;
    const proxy = { doc: db.doc.bind(db), runTransaction: <T>(body: (tx: import("firebase-admin/firestore").Transaction) => Promise<T>) => db.runTransaction(async tx => {
      if (first) {
        first = false; await body(tx);
        // Firestore rolls this explicit ABORTED callback back before invoking the next callback.
        throw Object.assign(Error("SYNTHETIC_TRANSACTION_ABORT"), { code: 10 });
      }
      // No reads/locks in this new callback yet; revoke before its fresh owning reads, avoiding lock inversion.
      await db.doc("executionAdmissionControl/runner-main").update({ enabled: false, revision: 2 });
      return body(tx);
    }) } as unknown as Firestore;
    const c = new ExecutionCoordinator(proxy, () => now, proofs, new Set(), { executions: seed.executions, publications, provider: ports.provider, limits: { daily: 100, concurrent: 20 } });
    await expect(c.prepareDsa(owner, i)).rejects.toThrow();
    expect((await db.doc(`executionOwners/${owner}/jobs/${i.requestId}`).get()).exists).toBe(false);
    expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(0); expect(ports.calls()).toBe(0);
  });
  it("replay and preclaim cancel remain valid under admission/provider/qualification outage", async () => {
    const { i } = await prepared(); await db.doc("executionAdmissionControl/runner-main").update({ enabled: false, revision: 2 });
    await db.doc("executionQualifications/synthetic-submit").delete(); ports.disable(); const before = await allValues();
    expect((await coordinator.prepareDsa(owner, i)).kind).toBe("REPLAY"); expect(await allValues()).toEqual(before);
    expect((await coordinator.cancelDsaPrepared(owner, { requestId: i.requestId })).kind).toBe("CANCELLED");
    expect((await db.doc("executionBudgetMonths/2026-10").get()).data()?.heldMicroUsd).toBe(0);
  });
  it("partial owned records fail closed without changing unrelated quota/money", async () => {
    const { i } = await prepared(), id = budgetDispatchId({ ownerUid: owner, requestId: i.requestId }); await db.doc(`executionPayloads/${id}`).delete();
    const before = await allValues(); await expect(coordinator.readDsaJob(owner, { requestId: i.requestId })).rejects.toThrow();
    await expect(coordinator.cancelDsaPrepared(owner, { requestId: i.requestId })).rejects.toThrow(); expect(await allValues()).toEqual(before);
  });
  it("Submit and Run terminal replay cannot duplicate progress or submitted history", async () => {
    for (const mode of ["submit", "run"] as const) {
      const { i } = await dispatched(input(mode)), s = await coordinator.inspectOwned(owner, i.requestId); if (s.attempt.format !== "v2") throw Error("EXPECTED_V2");
      const outcome = keepHandle(await proofs.verifyDsaOutcome(outputArtifact(s.attempt), s.attempt)); await coordinator.retain(owner, i.requestId, outcome);
      const certificate = keepHandle(proofs.gradeDsa(outcome, s.job, s.attempt, s.integrity, s.qualification, bank));
      const results = await Promise.all([coordinator.commitResult(owner, i.requestId, certificate), coordinator.commitResult(owner, i.requestId, certificate)]);
      expect(results.every(r => r.status === "COMMITTED")).toBe(true); expect(results.filter(r => r.replay)).toHaveLength(1);
      expect((await db.doc(`users/${owner}/submissions/${i.requestId}`).get()).exists).toBe(mode === "submit");
    }
  });
  it("fresh integrity barrier rejects a certificate minted before quarantine without losing final cost", async () => {
    const { i } = await dispatched(), s = await coordinator.inspectOwned(owner, i.requestId); if (s.attempt.format !== "v2") throw Error("EXPECTED_V2");
    const outcome = keepHandle(await proofs.verifyDsaOutcome(outputArtifact(s.attempt), s.attempt)); await coordinator.retain(owner, i.requestId, outcome);
    const certificate = keepHandle(proofs.gradeDsa(outcome, s.job, s.attempt, s.integrity, s.qualification, bank));
    await db.doc("executionResultIntegrity/current").update({ mode: "QUARANTINED", revision: 2 });
    expect((await coordinator.commitResult(owner, i.requestId, certificate)).status).toBe("QUARANTINED");
    const cost = keepHandle(await proofs.verifyDsaFinalCost(finalCost(s.attempt), s.attempt)); await coordinator.settleFinalCost(owner, i.requestId, cost);
    expect((await db.doc(`executionBudgetDispatches/${s.attempt.dispatchId}`).get()).data()?.state).toBe("SETTLED");
    expect((await db.doc(`users/${owner}/verifiedProgress/${artifact.revision}`).get()).exists).toBe(false);
  });
  it("publication disappearance after preparation cannot claim and has no provider side effect", async () => {
    const { i, p } = await prepared(); await db.doc("publicStudioVersions/api-vi--1").delete(); const before = await allValues();
    await expect(coordinator.claimDsaQualified(p.creation)).rejects.toThrow(); expect(await allValues()).toEqual(before);
    expect(await coordinator.readDsaJob(owner, { requestId: i.requestId })).toMatchObject({ job: { state: "PREPARED" } }); expect(ports.calls()).toBe(0);
  });
});
