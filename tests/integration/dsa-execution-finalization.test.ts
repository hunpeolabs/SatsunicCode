import { createHash, randomUUID } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { initializeApp, deleteApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore, type DocumentReference, type Transaction } from "firebase-admin/firestore";
import { ExecutionCoordinator, executionClientFingerprint } from "../../functions/src/execution/coordinator";
import { ExecutionController, type ExecutionProviderPort } from "../../functions/src/execution/controller";
import { executionIdentity, ExecutionLedger } from "../../functions/src/execution/ledger";
import { budgetDispatchId, ExecutionMoneyLedger } from "../../functions/src/execution/budget";
import { fixtureBankDigest } from "../../functions/src/execution/json-grader";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { ProofAuthority, metadataHash, qualifiedPolicyHash, qualifiedPolicySchema, qualificationSchema,
  receiptSchema, outcomeSchema, costSchema, type DispatchAttempt, type ProofHandle,
  type ExecutionProofVerifier, type VerifiedOutcomeArtifact, type VerifiedFinalCost,
} from "../../functions/src/execution/proofs";

const endpoint = process.env.DSA_FINALIZATION_EMULATOR_HOST;
const match = endpoint?.match(/^(127\.0\.0\.1|\[::1\]|(?:\d{1,3}\.){3}\d{1,3}):([1-9]\d{0,4})$/);
const host = match?.[1], port = Number(match?.[2]), pieces = host?.split("."), octets = pieces?.map(Number);
const privateV4 = octets?.length === 4 && octets.every((n, i) => n >= 0 && n <= 255 && String(n) === pieces?.[i]) &&
  (octets[0] === 10 || (octets[0] === 192 && octets[1] === 168) ||
    (octets[0] === 172 && octets[1]! >= 16 && octets[1]! <= 31));
const projectId = process.env.DSA_FINALIZATION_DEMO_PROJECT;
if (!match || port > 65535 || port === 8080 || !(host === "127.0.0.1" || host === "[::1]" || privateV4) ||
    process.env.FIRESTORE_EMULATOR_HOST !== endpoint || !/^demo-dsa-finalization-[a-z0-9-]{1,30}$/.test(projectId ?? ""))
  throw Error("Explicit allocated demo finalization Firestore required; shared8080 and production forbidden");

let app: App, db: Firestore, now: number, coordinator: ExecutionCoordinator, proofs: ProofAuthority;
let allocated: Map<string, DocumentReference>;
const owner = "finalization-owner", sha = (c = "a") => c.repeat(64), amount = 1000;
const globalPaths = { authority: "executionBudgetAuthority/runner-main", month: "executionBudgetMonths/2026-10",
  admission: "executionAdmissionControl/runner-main", liabilities: "executionLiabilities/runner-main",
  coverage: "executionLiabilityAuthority/runner-main", integrity: "executionResultIntegrity/current",
  qualification: "executionQualifications/finalization-q" };
const bank = { format: "dsa-json-bank-v1" as const, problemRevision: "duplicate-check-v1" as const,
  comparison: "exact-json-v1" as const, comparisonRevision: JSON_COMPARISON_REVISION,
  cases: [{ caseId: "case-0001", input: { nums: [] }, expected: false }] };
const reviewed = { problemRevision: bank.problemRevision, language: "python" as const,
  testRevision: "sha256-" + fixtureBankDigest(bank), runtimeRevision: "python-v1" };
const limits = { concurrent: 8, daily: 20 };
const syntheticVerifier: ExecutionProofVerifier = {
  receipt: async (raw) => receiptSchema.parse(raw),
  outcome: async (raw) => {
    const a = raw as VerifiedOutcomeArtifact;
    return { metadata: outcomeSchema.parse(a.metadata), ...(a.outputs ? { outputs: a.outputs } : {}) };
  }, finalCost: async (raw) => costSchema.parse(raw),
};
// Synthetic identity verifier is injected only here. No provider authenticity or qualification is claimed.
function track(path: string) { const ref = db.doc(path); allocated.set(path, ref); return ref; }
function request(mode: "run" | "submit" = "submit") {
  const input = { requestId: randomUUID(), source: "synthetic inert source; never execute", problemRevision: reviewed.problemRevision,
    language: reviewed.language, mode };
  const d = budgetDispatchId({ ownerUid: owner, requestId: input.requestId });
  for (const path of [`executionOwners/${owner}`, `executionOwners/${owner}/days/2026-10-13`,
    `executionOwners/${owner}/jobs/${input.requestId}`, `executionPayloads/${d}`, `executionBudgetDispatches/${d}`,
    `executionAttempts/${d}`, `executionResults/${d}`, `executionCancelIntents/${d}`, `executionLocalFences/${d}`,
    `executionReadLeases/${d}`, `executionCostIncidents/${d}`, `users/${owner}/submissions/${input.requestId}`,
    `users/${owner}/verifiedProgress/${input.problemRevision}`]) track(path);
  return input;
}
type Request = ReturnType<typeof request>;
function policy(input: Request) {
  const job = executionIdentity(owner, input, reviewed, Date.UTC(2026, 9, 13, 12));
  return qualifiedPolicySchema.parse({ format: "v1", ownerUid: owner, requestId: input.requestId,
    payloadHash: job.payloadHash, clientFingerprint: executionClientFingerprint(owner, input), binding: job.binding,
    language: input.language, interface: "json-solve-v1", suiteDigest: fixtureBankDigest(bank), comparison: bank.comparison,
    comparisonRevision: bank.comparisonRevision, graderRevision: "json-grader-v1", imageId: "qualified-image",
    entrypointHash: sha("a"), harnessHash: sha("b"), protocolHash: sha("c"), resourceProfileHash: sha("d"), preIoProfileHash: sha("e"),
    target: { workspace: "hunpeo97", environment: "main", app: "dsa-qualified", productionProject: "satsuniccode" },
    qualificationId: "finalization-q", qualificationRevision: 1, policyRevision: sha("f"),
    verifiedAtMs: Date.UTC(2026, 9, 13, 12) - 1000, expiresAtMs: Date.UTC(2026, 9, 13, 12) + 60_000,
    worstCostMicroUsd: amount });
}
function qualification(input: Request) {
  const p = policy(input);
  return qualificationSchema.parse({ format: "v1", revision: 1, status: "QUALIFIED", policyHash: qualifiedPolicyHash(p),
    suiteDigest: p.suiteDigest, comparisonRevision: p.comparisonRevision, graderRevision: p.graderRevision,
    runtimeRevision: p.binding.runtimeRevision, imageId: p.imageId, harnessHash: p.harnessHash, protocolHash: p.protocolHash,
    dispatchFromMs: p.verifiedAtMs, dispatchUntilMs: p.expiresAtMs });
}
function evidence() { return { verifier: "synthetic-demo-only", evidenceHash: sha(), evidenceRef: "private/demo-evidence", verifiedAtMs: now }; }
function receipt(a: DispatchAttempt) { return receiptSchema.parse({ format: "v1", attemptId: a.attemptId, dispatchId: a.dispatchId,
  target: a.policy.target, imageId: a.policy.imageId, providerId: "sb-demo12345", responseIdentityHash: sha(), evidence: evidence() }); }
function artifact(a: DispatchAttempt, output = "false"): VerifiedOutcomeArtifact & {
  metadata: Extract<VerifiedOutcomeArtifact["metadata"], { kind: "COMPLETE_CASE_BUNDLE" }>;
  outputs: NonNullable<VerifiedOutcomeArtifact["outputs"]>;
} {
  const stdout = new TextEncoder().encode(output), outputs = [{ caseId: "case-0001", exitCode: 0, stdout }];
  return { metadata: { format: "v1", kind: "COMPLETE_CASE_BUNDLE", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, providerId: receipt(a).providerId,
    harnessHash: a.policy.harnessHash, protocolHash: a.policy.protocolHash, artifactRef: "private/demo-artifact",
    rawByteLength: stdout.byteLength, caseCount: 1, diagnosticDigest: createHash("sha256").update("").digest("hex"), diagnosticByteLength: 0,
    byteDigest: metadataHash({ cases: outputs.map((o) => [o.caseId, o.exitCode,
      createHash("sha256").update(o.stdout).digest("hex")]), diagnosticDigest: createHash("sha256").update("").digest("hex"), diagnosticByteLength: 0 }), evidence: evidence() }, outputs };
}
function cost(a: DispatchAttempt, actual = 1000): VerifiedFinalCost {
  return costSchema.parse({ format: "v1", origin: "PROVIDER_FINAL", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, providerId: receipt(a).providerId, originalMonth: a.originMonth,
    kind: "CREATED_FINAL", actualGrossMicroUsd: actual, currency: "USD", finality: "AUTHORITATIVE_FINAL",
    allocationPeriods: [a.originMonth], allocationEvidenceHash: sha("b"), evidence: evidence() });
}
function trackHandle(handle: ProofHandle) {
  const p = proofs.read(handle); track(`executionProofs/${metadataHash({ kind: p.kind, data: p.data })}`); return handle;
}
async function prepared(input = request()) {
  await coordinator.prepareQualified(owner, input, reviewed, limits, amount);
  return input;
}
async function claimed(input = request()) {
  await prepared(input);
  const permit = await coordinator.claimQualified(owner, input.requestId, policy(input));
  if (!permit) throw Error("DEMO_CLAIM_FAILED");
  return { input, permit };
}
async function dispatched(input = request()) {
  const c = await claimed(input), identity = coordinator.takePermit(c.permit);
  await coordinator.beginConsume(identity); const attempt = await coordinator.consumeGate(identity);
  const h = trackHandle(await proofs.verifyReceipt(receipt(attempt), attempt));
  await coordinator.recordReceipt(owner, input.requestId, h);
  return { ...c, attempt };
}
async function certificate(input: Request, output = "false") {
  const s = await coordinator.inspect(owner, input.requestId);
  const h = trackHandle(await proofs.verifyOutcome(artifact(s.attempt, output), s.attempt));
  await coordinator.retain(owner, input.requestId, h);
  return trackHandle(proofs.grade(h, s.job, s.attempt, s.integrity, s.qualification, bank));
}
async function projection(input: Request) {
  const d = budgetDispatchId({ ownerUid: owner, requestId: input.requestId });
  const paths = { job: `executionOwners/${owner}/jobs/${input.requestId}`, money: `executionBudgetDispatches/${d}`,
    quota: `executionOwners/${owner}`, day: `executionOwners/${owner}/days/2026-10-13`, month: globalPaths.month,
    liabilities: globalPaths.liabilities, admission: globalPaths.admission, result: `executionResults/${d}`,
    submission: `users/${owner}/submissions/${input.requestId}`, progress: `users/${owner}/verifiedProgress/${input.problemRevision}` };
  const entries = await Promise.all(Object.entries(paths).map(async ([key, path]) => [key, (await db.doc(path).get()).data()] as const));
  return Object.fromEntries(entries) as Record<keyof typeof paths, Record<string, any> | undefined>;
}
async function settle(input: Request, actual = 1000, allocation?: string[]) {
  const s = await coordinator.inspect(owner, input.requestId);
  const raw = { ...cost(s.attempt, actual), ...(allocation ? { allocationPeriods: allocation } : {}) };
  const h = trackHandle(await proofs.verifyFinalCost(raw, s.attempt));
  return coordinator.settleFinalCost(owner, input.requestId, h);
}

type QualifiedGateStage = "CLAIM" | "BEGIN" | "CONSUME" | "PRE_IO" | "FINAL_CHECK";
async function assertKnownLiabilityGate(stage: QualifiedGateStage) {
  for (const shape of ["missing", "zero", "short"] as const) {
    const input = await prepared();
    let identity: ReturnType<ExecutionCoordinator["takePermit"]> | undefined;
    let fence: Awaited<ReturnType<ExecutionCoordinator["preIoFence"]>> | undefined;
    if (stage !== "CLAIM") {
      const permit = await coordinator.claimQualified(owner, input.requestId, policy(input));
      if (!permit) throw Error("DEMO_CLAIM_FAILED"); identity = coordinator.takePermit(permit);
      if (stage !== "BEGIN") await coordinator.beginConsume(identity);
      if (stage === "PRE_IO" || stage === "FINAL_CHECK") await coordinator.consumeGate(identity);
      if (stage === "FINAL_CHECK") fence = await coordinator.preIoFence(identity);
    }
    const original = (await db.doc(globalPaths.liabilities).get()).data()!;
    const bad = { ...original, openByOriginMonth: shape === "missing" ? {} : { "2026-10": {
      openCount: shape === "zero" ? 0 : 1, heldMicroUsd: shape === "short" ? amount - 1 : 0,
    } } };
    await db.doc(globalPaths.liabilities).set(bad);
    if (fence) fence.raw.liabilities = bad;
    const before = await projection(input);
    const attemptRef = db.doc(`executionAttempts/${budgetDispatchId({ ownerUid: owner, requestId: input.requestId })}`);
    const beforeAttempt = (await attemptRef.get()).data();
    if (stage === "CLAIM") await expect(coordinator.claimQualified(owner, input.requestId, policy(input))).rejects.toThrow("KNOWN_LIABILITY_MISSING");
    if (stage === "BEGIN") await expect(coordinator.beginConsume(identity!)).rejects.toThrow("KNOWN_LIABILITY_MISSING");
    if (stage === "CONSUME") await expect(coordinator.consumeGate(identity!)).rejects.toThrow("KNOWN_LIABILITY_MISSING");
    if (stage === "PRE_IO") await expect(coordinator.preIoFence(identity!)).rejects.toThrow("KNOWN_LIABILITY_MISSING");
    if (stage === "FINAL_CHECK") expect(() => coordinator.validatePreIo(fence!)).toThrow("KNOWN_LIABILITY_MISSING");
    expect(await projection(input)).toEqual(before); expect((await attemptRef.get()).data()).toEqual(beforeAttempt);
    if (stage === "CLAIM") expect(beforeAttempt).toBeUndefined();
    // Explicitly restore this test's exact synthetic control for its next independent negative fixture.
    await db.doc(globalPaths.liabilities).set(original);
  }
}

beforeEach(async () => {
  now = Date.UTC(2026, 9, 13, 12); allocated = new Map();
  app = initializeApp({ projectId: projectId! }, randomUUID()); db = getFirestore(app);
  proofs = new ProofAuthority(syntheticVerifier); coordinator = new ExecutionCoordinator(db, () => now, proofs);
  const sample = request(), batch = db.batch();
  const controls: Record<string, unknown> = {
    [globalPaths.authority]: { workspace: "hunpeo97", environment: "main", enabled: true, revision: sha(), billingMonth: "2026-10",
      verifiedAtMs: now - 1000, expiresAtMs: now + 60_000, totalUsageLimitMicroUsd: 42_000_000,
      netSpendLimitMicroUsd: 12_000_000, ledgerLimitMicroUsd: 42_000_000, untrackedUsageMicroUsd: 0 },
    [globalPaths.month]: { month: "2026-10", heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: sha() },
    [globalPaths.admission]: { format: "v1", revision: 1, enabled: true, overrunLatched: false },
    [globalPaths.liabilities]: { format: "v1", generationHash: sha(), revision: 0, allocationReviewRevision: 0, openByOriginMonth: {} },
    [globalPaths.coverage]: { format: "v1", generationHash: sha(), coveredBillingMonth: "2026-10", coverage: "COMPLETE", externalUnknownResolved: true,
      externalEvidenceHash: sha(), clearedAllocationReviewRevision: 0, budgetAuthorityRevision: sha(), periodExpenseEvidenceHash: sha(),
      verifiedAtMs: now - 1000, expiresAtMs: now + 60_000 },
    [globalPaths.integrity]: { format: "v1", revision: 1, mode: "OPEN" },
    [globalPaths.qualification]: qualification(sample),
  };
  for (const [path, value] of Object.entries(controls)) batch.set(track(path), value);
  await batch.commit();
});
afterEach(async () => {
  // Exact named refs only in this explicitly allocated disposable demo. Never list/reset/sweep/reseed another project.
  const batch = db.batch(); for (const ref of allocated.values()) batch.delete(ref);
  await batch.commit(); await db.terminate(); await deleteApp(app);
});

describe("owned finalization conservation on allocated demo Firestore; synthetic ports only", () => {
  it("prepares one tracked liability on concurrent replay and preclaim cancel removes it once", async () => {
    const input = request();
    await Promise.all(Array.from({ length: 4 }, () => prepared(input)));
    expect((await projection(input)).month?.heldMicroUsd).toBe(amount);
    await Promise.all(Array.from({ length: 4 }, () => coordinator.cancelPrepared(owner, input.requestId)));
    const p = await projection(input);
    expect(p.month?.heldMicroUsd).toBe(0); expect(p.quota?.active).toBe(0); expect(p.day?.count).toBe(1);
    expect(p.liabilities?.openByOriginMonth["2026-10"]).toEqual({ openCount: 0, heldMicroUsd: 0 });
  });
  it("does not adopt the legacy preparation/claim boolean into qualified permits or local-zero recovery", async () => {
    const input = request(); await coordinator.prepare(owner, input, reviewed, limits, amount);
    expect(await coordinator.claim(owner, input.requestId)).toBe(true);
    await expect(coordinator.claimQualified(owner, input.requestId, policy(input))).rejects.toThrow("FINALIZATION_PROTOCOL_REQUIRED");
    await expect(coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST")).rejects.toThrow("FINALIZATION_PROTOCOL_REQUIRED");
    const fresh = await prepared();
    await expect(coordinator.claim(owner, fresh.requestId)).rejects.toThrow("QUALIFIED_CLAIM_REQUIRED");
  });
  it("claim races return one opaque permit and cannot reconstruct it after a restart", async () => {
    const input = await prepared();
    const permits = await Promise.all(Array.from({ length: 4 }, () => coordinator.claimQualified(owner, input.requestId, policy(input))));
    expect(permits.filter(Boolean)).toHaveLength(1);
    const handle = permits.find(Boolean)!;
    expect(JSON.stringify(handle)).toBe("{}");
    const restarted = new ExecutionCoordinator(db, () => now, proofs);
    expect(() => restarted.takePermit(handle)).toThrow("INVALID_OR_CONSUMED_PERMIT");
    expect(await restarted.claimQualified(owner, input.requestId, policy(input))).toBeNull();
  });
  it("revocation after heavy grading leaves proof retained and all result/progress/quota projections unchanged", async () => {
    const { input } = await dispatched(), h = await certificate(input), before = await projection(input);
    await db.doc(globalPaths.qualification).update({ status: "REVOKED", revision: 2 });
    expect((await coordinator.commitResult(owner, input.requestId, h)).status).toBe("QUARANTINED");
    expect(await projection(input)).toEqual(before);
    const p = proofs.read(h); expect((await db.doc(`executionProofs/${metadataHash({ kind: p.kind, data: p.data })}`).get()).exists).toBe(true);
  });
  it("simulated callback retry reads current integrity instead of stale grading authority", async () => {
    const { input } = await dispatched(), h = await certificate(input);
    const retryDb = { doc: db.doc.bind(db), runTransaction: <T>(body: (tx: Transaction) => Promise<T>) => db.runTransaction(async (tx) => {
      // Discard first callback's writes. This tests callback freshness, not the SDK conflict implementation.
      const first = { get: tx.get.bind(tx), set: () => first, create: () => first } as unknown as Transaction;
      await body(first);
      const retry = { get: async (ref: DocumentReference) => {
        const snapshot = await tx.get(ref);
        return ref.path === globalPaths.integrity ? { exists: true, data: () => ({ format: "v1", revision: 2, mode: "OPEN" }) } : snapshot;
      }, set: tx.set.bind(tx), create: tx.create.bind(tx) } as unknown as Transaction;
      return body(retry);
    }) } as unknown as Firestore;
    const c = new ExecutionCoordinator(retryDb, () => now, proofs);
    const before = await projection(input);
    expect((await c.commitResult(owner, input.requestId, h)).status).toBe("QUARANTINED");
    expect(await projection(input)).toEqual(before);
  });
  it("revoked then unchanged-policy requalified evidence needs a fresh certificate and retry-time authority", async () => {
    const { input } = await dispatched(), stale = await certificate(input);
    const original = (await db.doc(globalPaths.qualification).get()).data()!;
    await db.doc(globalPaths.qualification).set({ ...original, status: "REVOKED", revision: 2 });
    await expect(certificate(input)).rejects.toThrow("QUALIFICATION_UNAVAILABLE");
    for (const patch of [{ runtimeRevision: "foreign-runtime" }, { suiteDigest: sha("b") }]) {
      await db.doc(globalPaths.qualification).set({ ...original, ...patch, revision: 3 });
      await expect(certificate(input)).rejects.toThrow("QUALIFICATION_UNAVAILABLE");
    }
    now += 120_000;
    // Original dispatch snapshot proves past authorization; this record freshly authorizes evaluation.
    await db.doc(globalPaths.qualification).set({ ...original, revision: 3, dispatchFromMs: now, dispatchUntilMs: now + 60_000 });
    expect((await coordinator.commitResult(owner, input.requestId, stale)).status).toBe("QUARANTINED");
    const fresh = await certificate(input), before = await projection(input);
    const retryDb = { doc: db.doc.bind(db), runTransaction: <T>(body: (tx: Transaction) => Promise<T>) => db.runTransaction(async (tx) => {
      const first = { get: tx.get.bind(tx), set: () => first, create: () => first } as unknown as Transaction;
      await body(first);
      const retry = { get: async (ref: DocumentReference) => {
        const snapshot = await tx.get(ref);
        return ref.path === globalPaths.qualification ? { exists: true, data: () => ({ ...original, status: "REVOKED", revision: 4 }) } : snapshot;
      }, set: tx.set.bind(tx), create: tx.create.bind(tx) } as unknown as Transaction;
      return body(retry);
    }) } as unknown as Firestore;
    expect((await new ExecutionCoordinator(retryDb, () => now, proofs).commitResult(owner, input.requestId, fresh)).status).toBe("QUARANTINED");
    expect(await projection(input)).toEqual(before);
    expect((await coordinator.commitResult(owner, input.requestId, fresh)).status).toBe("COMMITTED");
  });
  it("fresh last pre-I/O authority blocks latch changes and synchronous expiry without releasing hold", async () => {
    const { input, permit } = await claimed(), identity = coordinator.takePermit(permit);
    await coordinator.beginConsume(identity); await coordinator.consumeGate(identity);
    await db.doc(globalPaths.admission).set({ format: "v1", revision: 2, enabled: true, overrunLatched: true,
      firstOverrunIncidentRef: "executionCostIncidents/existing" });
    await expect(coordinator.preIoFence(identity)).rejects.toThrow("ADMISSION_DISABLED");
    expect((await projection(input)).month?.heldMicroUsd).toBe(amount);
    // The next fixture explicitly restores only a synthetic control to test the final clock seam.
    await db.doc(globalPaths.admission).set({ format: "v1", revision: 3, enabled: true, overrunLatched: false });
    const fence = await coordinator.preIoFence(identity); now += 60_000;
    expect(() => coordinator.validatePreIo(fence)).toThrow("BUDGET_AUTHORITY_UNAVAILABLE");
    expect((await projection(input)).month?.heldMicroUsd).toBe(amount);
  });
  it("kill, latched overrun and expired dispatch window do not invalidate an authorized current-integrity result", async () => {
    const { input } = await dispatched(), h = await certificate(input);
    now += 120_000;
    await db.doc(globalPaths.admission).set({ format: "v1", revision: 2, enabled: false, overrunLatched: true,
      firstOverrunIncidentRef: "executionCostIncidents/previous" });
    expect((await coordinator.commitResult(owner, input.requestId, h)).status).toBe("COMMITTED");
    const p = await projection(input); expect(p.progress?.firstAcceptedRequestId).toBe(input.requestId);
    expect(p.money?.state).toBe("RECEIPTED"); expect(p.month?.heldMicroUsd).toBe(amount);
  });
  it("identical concurrent result replays write one history/progress and release active once", async () => {
    const { input } = await dispatched(), h = await certificate(input);
    await Promise.all(Array.from({ length: 4 }, () => coordinator.commitResult(owner, input.requestId, h)));
    const p = await projection(input);
    expect(p.job?.verdict).toBe("ACCEPTED"); expect(p.submission?.verdict).toBe("ACCEPTED");
    expect(p.progress?.firstAcceptedRequestId).toBe(input.requestId); expect(p.quota?.active).toBe(0);
    await db.doc(globalPaths.integrity).update({ mode: "QUARANTINED", revision: 2 });
    expect((await coordinator.commitResult(owner, input.requestId, h)).replay).toBe(true);
    expect(await projection(input)).toEqual(p);
  });
  it("conflicting completed proof cannot replace an absorbing result or first accepted request", async () => {
    const a = await dispatched(), first = await certificate(a.input); await coordinator.commitResult(owner, a.input.requestId, first);
    const conflicting = await certificate(a.input, "true");
    await expect(coordinator.commitResult(owner, a.input.requestId, conflicting)).rejects.toThrow("CONFLICTING_RESULT");
    const b = await dispatched(), second = await certificate(b.input); await coordinator.commitResult(owner, b.input.requestId, second);
    expect((await projection(b.input)).progress?.firstAcceptedRequestId).toBe(a.input.requestId);
  });
  it("Run and authenticated infrastructure failure never create submission or verified progress", async () => {
    const run = await dispatched(request("run")), h = await certificate(run.input);
    await coordinator.commitResult(owner, run.input.requestId, h);
    const p = await projection(run.input); expect(p.submission).toBeUndefined(); expect(p.progress).toBeUndefined();
    const failed = await dispatched(), s = await coordinator.inspect(owner, failed.input.requestId);
    const raw = { metadata: { format: "v1", kind: "AUTHENTICATED_PHASE_FAILURE", attemptId: s.attempt.attemptId,
      dispatchId: s.attempt.dispatchId, target: s.attempt.policy.target, imageId: s.attempt.policy.imageId, providerId: receipt(s.attempt).providerId,
      harnessHash: s.attempt.policy.harnessHash, protocolHash: s.attempt.policy.protocolHash,
      origin: "PROVIDER_EXECUTION", phase: "SUPERVISE", category: "INFRASTRUCTURE", terminalProofHash: sha(), evidence: evidence() } };
    const outcome = trackHandle(await proofs.verifyOutcome(raw, s.attempt)); await coordinator.retain(owner, failed.input.requestId, outcome);
    const cert = trackHandle(proofs.grade(outcome, s.job, s.attempt, s.integrity, s.qualification, bank));
    await coordinator.commitResult(owner, failed.input.requestId, cert);
    const q = await projection(failed.input); expect(q.job?.state).toBe("FAILED_INFRA");
    expect(q.submission).toBeUndefined(); expect(q.progress).toBeUndefined(); expect(q.month?.heldMicroUsd).toBe(2 * amount);
  });
  it("rejects wrong image/target/attempt and incomplete or altered raw byte bundles before projection", async () => {
    const { input, attempt } = await dispatched(), before = await projection(input);
    const good = artifact(attempt);
    for (const patch of [{ imageId: "foreign-image" }, { attemptId: randomUUID() }, { target: { ...attempt.policy.target, app: "foreign" } },
      { rawByteLength: 1 }, { byteDigest: sha("f") }])
      await expect(proofs.verifyOutcome({ ...good, metadata: { ...good.metadata, ...patch } }, attempt)).rejects.toThrow();
    await expect(proofs.verifyOutcome({ ...good, outputs: [] }, attempt)).rejects.toThrow("INCOMPLETE_CASE_BUNDLE");
    expect(await projection(input)).toEqual(before);
  });
  it("cost-first and result-first converge; final money alone never awards progress", async () => {
    for (const resultFirst of [false, true]) {
      const { input } = await dispatched(), h = await certificate(input);
      if (resultFirst) await coordinator.commitResult(owner, input.requestId, h);
      await settle(input, 500);
      if (!resultFirst) { expect((await projection(input)).submission).toBeUndefined(); await coordinator.commitResult(owner, input.requestId, h); }
      const p = await projection(input); expect(p.money?.finalCostMicroUsd).toBe(500); expect(p.month?.heldMicroUsd).toBe(0);
      expect(p.progress?.firstAcceptedRequestId).toBeDefined(); expect(p.quota?.active).toBe(0);
    }
  });
  it("authenticated noncreation with nonzero final cost releases no fabricated receipt or learner verdict", async () => {
    const { input, permit } = await claimed(), identity = coordinator.takePermit(permit);
    await coordinator.beginConsume(identity); const a = await coordinator.consumeGate(identity);
    const raw = { ...cost(a, 317), providerId: undefined, kind: "NOT_CREATED_FINAL" };
    // Omitted means absent, not a JSON null or guessed provider ID.
    Reflect.deleteProperty(raw, "providerId");
    const h = trackHandle(await proofs.verifyFinalCost(raw, a));
    await coordinator.settleFinalCost(owner, input.requestId, h);
    expect((await projection(input)).progress).toBeUndefined();
    const outcome = trackHandle(proofs.noncreationOutcome(h, a)); await coordinator.retain(owner, input.requestId, outcome);
    const s = await coordinator.inspect(owner, input.requestId), cert = trackHandle(proofs.grade(outcome, s.job, a, s.integrity, s.qualification, undefined));
    await coordinator.commitResult(owner, input.requestId, cert);
    const p = await projection(input); expect(p.money?.finalCostMicroUsd).toBe(317); expect(p.money?.providerId).toBeUndefined();
    expect(p.job?.state).toBe("FAILED_INFRA"); expect(p.job?.verdict).toBeUndefined(); expect(p.quota?.active).toBe(0);
    expect(p.submission).toBeUndefined(); expect(p.progress).toBeUndefined();
    const value = proofs.read(outcome); if (value.kind !== "OUTCOME") throw Error("DEMO_NONCREATION");
    await expect(proofs.verifyOutcome({ metadata: value.data }, a)).rejects.toThrow("INVALID_PHASE_PROOF");
    await expect(proofs.verifyFinalCost({ ...raw, attemptId: randomUUID() }, a)).rejects.toThrow("PROOF_ASSOCIATION_MISMATCH");
  });
  it("duplicate settlement is a no-op and conflicting/nonfinal billing cannot overwrite or release", async () => {
    const { input, attempt } = await dispatched(); await settle(input, 900);
    const before = await projection(input); expect((await settle(input, 900)).replay).toBe(true); expect(await projection(input)).toEqual(before);
    await expect(settle(input, 901)).rejects.toThrow("CONFLICTING_FINAL_COST");
    await expect(proofs.verifyFinalCost({ ...cost(attempt), finality: "PROVISIONAL" }, attempt)).rejects.toThrow();
    await expect(proofs.verifyFinalCost({ ...cost(attempt), allocationPeriods: [] }, attempt)).rejects.toThrow();
    expect(await projection(input)).toEqual(before);
  });
  it("overrun with ample headroom still latches admission off and records exact actual cost once", async () => {
    const { input } = await dispatched(); await settle(input, amount + 1);
    const p = await projection(input); expect(p.month?.spentMicroUsd).toBe(amount + 1); expect(p.admission?.overrunLatched).toBe(true);
    const incident = p.admission?.firstOverrunIncidentRef;
    expect(incident).toBeDefined(); expect((await settle(input, amount + 1)).replay).toBe(true);
    expect((await projection(input)).admission?.firstOverrunIncidentRef).toBe(incident);
    const fresh = request(); await expect(prepared(fresh)).rejects.toThrow("ADMISSION_DISABLED");
    expect((await projection(fresh)).job).toBeUndefined();
  });
  it("settlement/admission races cannot dispatch after an overrun latch commits", async () => {
    const old = await dispatched(), fresh = request();
    await Promise.allSettled([settle(old.input, amount + 1), prepared(fresh)]);
    await expect(coordinator.claimQualified(owner, fresh.requestId, policy(fresh))).rejects.toThrow();
    expect((await projection(old.input)).admission?.overrunLatched).toBe(true);
    const next = request(); await expect(prepared(next)).rejects.toThrow("ADMISSION_DISABLED");
  });
  it("prior-origin hold blocks a fresh zero month; provider settlement then sets an allocation review barrier", async () => {
    const { input } = await dispatched(); now = Date.UTC(2026, 10, 1, 12);
    const oldAuthority = (await db.doc(globalPaths.authority).get()).data()!;
    const oldCoverage = (await db.doc(globalPaths.coverage).get()).data()!;
    await db.doc(globalPaths.authority).set({ ...oldAuthority, billingMonth: "2026-11", revision: sha("b"), verifiedAtMs: now - 1000, expiresAtMs: now + 60_000 });
    await db.doc(globalPaths.coverage).set({ ...oldCoverage, coveredBillingMonth: "2026-11", budgetAuthorityRevision: sha("b"), verifiedAtMs: now - 1000, expiresAtMs: now + 60_000 });
    await track("executionBudgetMonths/2026-11").set({ month: "2026-11", heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: sha() });
    const fresh = request(); track(`executionOwners/${owner}/days/2026-11-01`);
    await expect(prepared(fresh)).rejects.toThrow("PRIOR_OR_FUTURE_LIABILITY");
    await settle(input, 500, ["2026-11"]);
    expect((await projection(input)).liabilities?.allocationReviewRevision).toBe(1);
    await expect(prepared(fresh)).rejects.toThrow("GLOBAL_LIABILITY_AUTHORITY_UNAVAILABLE");
    // This test does not synthesize live/operator reconciliation or clear the external42 hold.
  });
  it("same-origin future allocation also blocks new admission until reviewed coverage catches up", async () => {
    const { input } = await dispatched(); await settle(input, 500, ["2026-10", "2026-11"]);
    const fresh = request(); await expect(prepared(fresh)).rejects.toThrow("GLOBAL_LIABILITY_AUTHORITY_UNAVAILABLE");
  });
  it("external UNKNOWN remains an admission blocker and missing controls cannot initialize healthy defaults", async () => {
    const input = request(); await db.doc(globalPaths.coverage).update({ externalUnknownResolved: false });
    await expect(prepared(input)).rejects.toThrow("GLOBAL_LIABILITY_AUTHORITY_UNAVAILABLE");
    await db.doc(globalPaths.coverage).delete(); await expect(prepared(input)).rejects.toThrow();
    expect((await projection(input)).month?.heldMicroUsd).toBe(0); expect((await projection(input)).job).toBeUndefined();
  });
  it("lost unconsumed permit releases active but retains financial hold without zero-pre-I/O evidence", async () => {
    const { input } = await claimed();
    const a = await coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST"); expect(a.settledZero).toBe(false);
    const p = await projection(input); expect(p.job?.state).toBe("FAILED_INFRA"); expect(p.quota?.active).toBe(0);
    expect(p.money?.state).toBe("UNKNOWN"); expect(p.month?.heldMicroUsd).toBe(amount);
    expect((await coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST")).replay).toBe(true);
  });
  it("confirmed local-zero fence and consume-intent race conserve money and active quota", async () => {
    coordinator = new ExecutionCoordinator(db, () => now, proofs, new Set([sha("e")]));
    const { input, permit } = await claimed(), identity = coordinator.takePermit(permit);
    await Promise.allSettled([coordinator.beginConsume(identity), coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST")]);
    const s = await coordinator.inspect(owner, input.requestId), p = await projection(input);
    if (s.attempt.gateState === "ABORTED_BEFORE_IO") {
      expect(p.money?.state).toBe("SETTLED"); expect(p.month?.heldMicroUsd).toBe(0); expect(p.quota?.active).toBe(0);
      await expect(coordinator.consumeGate(identity)).rejects.toThrow();
    } else {
      expect(s.attempt.consumeStarted).toBe(true); expect(p.month?.heldMicroUsd).toBe(amount); expect(p.quota?.active).toBe(1);
      await expect(coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST")).rejects.toThrow("LOCAL_ABORT_NOT_PROVEN");
    }
  });
  it("consumed gate before an SDK call/crash remains UNKNOWN and cannot settle local zero", async () => {
    coordinator = new ExecutionCoordinator(db, () => now, proofs, new Set([sha("e")]));
    const { input, permit } = await claimed(), identity = coordinator.takePermit(permit);
    await coordinator.beginConsume(identity); await coordinator.consumeGate(identity); await coordinator.markUnknown(owner, input.requestId);
    await expect(coordinator.abortUnconsumed(owner, input.requestId, "LOCAL_PREPARATION_FAILED")).rejects.toThrow("LOCAL_ABORT_NOT_PROVEN");
    expect((await projection(input)).month?.heldMicroUsd).toBe(amount);
  });
  it("postclaim cancellation is intent only; completion remains absorbing with held billing", async () => {
    const { input } = await dispatched(), h = await certificate(input);
    await Promise.all([coordinator.recordCancelIntent(owner, input.requestId), coordinator.recordCancelIntent(owner, input.requestId)]);
    const before = await projection(input); expect(before.job?.state).toBe("DISPATCHING"); expect(before.month?.heldMicroUsd).toBe(amount);
    await coordinator.commitResult(owner, input.requestId, h); const complete = await projection(input);
    await coordinator.recordCancelIntent(owner, input.requestId); expect(await projection(input)).toEqual(complete);
  });
  it("receipt persistence precedes readback and ambiguous create never causes another provider invocation", async () => {
    const { input, permit } = await claimed(); let creates = 0, reads = 0;
    const provider: ExecutionProviderPort = { available: true, createOnce: async ({ attempt }) => { creates++; return receipt(attempt); },
      readKnown: async ({ providerId }) => {
        reads++; expect((await projection(input)).money?.providerId).toBe(providerId); return {};
      } };
    const controller = new ExecutionController(coordinator, proofs, provider, () => now);
    const beforeDispatch = await coordinator.inspect(owner, input.requestId);
    track(`executionProofs/${metadataHash({ kind: "RECEIPT", data: receipt(beforeDispatch.attempt) })}`);
    await controller.dispatch(permit); expect(reads).toBe(0); expect(creates).toBe(1);
    await expect(controller.dispatch(permit)).rejects.toThrow("INVALID_OR_CONSUMED_PERMIT");
    expect((await controller.reconcile(owner, input.requestId, bank)).status).toBe("READBACK_COMPLETE");
    expect(creates).toBe(1); expect(reads).toBe(1);
  });
  it("all standalone legacy mutators still deny newly owned records", async () => {
    const { input } = await dispatched();
    await expect(new ExecutionLedger(db).claim(owner, input.requestId, now)).rejects.toThrow("COORDINATOR_OWNED_OPERATION");
    await expect(new ExecutionMoneyLedger(db).claim(budgetDispatchId({ ownerUid: owner, requestId: input.requestId }))).rejects.toThrow("COORDINATOR_OWNED_OPERATION");
  });
  it("bad receipt/partial outcome cannot suppress valid overrun cost or double-settle its replay", async () => {
    const { input, attempt } = await dispatched();
    const rawCost = cost(attempt, amount + 1), partial = { ...artifact(attempt), outputs: [] };
    trackHandle(await proofs.verifyFinalCost(rawCost, attempt));
    let creates = 0, reads = 0;
    const provider: ExecutionProviderPort = { available: true,
      createOnce: async () => { creates++; throw Error("MUST_NOT_RECREATE"); },
      readKnown: async ({ providerId }) => {
        reads++; expect(providerId).toBe(receipt(attempt).providerId);
        return { receipt: { malformed: true, privateBody: "must not expose" }, outcome: partial, finalCost: rawCost };
      } };
    const controller = new ExecutionController(coordinator, proofs, provider, () => now);
    const first = await controller.reconcile(owner, input.requestId, bank);
    expect(first.status).toBe("READBACK_PENDING");
    expect(first.pendingComponents).toEqual([{ component: "RECEIPT", code: "PENDING_VERIFICATION" },
      { component: "OUTCOME", code: "PENDING_VERIFICATION" }]);
    expect(JSON.stringify(first)).not.toContain("must not expose");
    const p = await projection(input);
    expect(p.job?.state).toBe("UNKNOWN"); expect(p.job?.verdict).toBeUndefined();
    expect(p.money?.state).toBe("SETTLED"); expect(p.money?.finalCostMicroUsd).toBe(amount + 1);
    expect(p.month?.heldMicroUsd).toBe(0); expect(p.month?.spentMicroUsd).toBe(amount + 1);
    expect(p.liabilities?.openByOriginMonth["2026-10"]).toEqual({ openCount: 0, heldMicroUsd: 0 });
    expect(p.admission?.overrunLatched).toBe(true); expect(p.quota?.active).toBe(1);
    expect(p.submission).toBeUndefined(); expect(p.progress).toBeUndefined(); expect(p.result).toBeUndefined();
    now += 16_001;
    const replay = await controller.reconcile(owner, input.requestId, bank);
    expect(replay.status).toBe("READBACK_PENDING"); expect(replay.pendingComponents.length).toBeLessThanOrEqual(4);
    expect(await projection(input)).toEqual(p); expect(creates).toBe(0); expect(reads).toBe(2);
  });
  it("a bad final-cost component cannot suppress a separately valid complete outcome", async () => {
    const { input, attempt } = await dispatched(), complete = artifact(attempt);
    const outcome = trackHandle(await proofs.verifyOutcome(complete, attempt));
    const snapshot = await coordinator.inspect(owner, input.requestId);
    trackHandle(proofs.grade(outcome, snapshot.job, attempt, snapshot.integrity, snapshot.qualification, bank));
    const provider: ExecutionProviderPort = { available: true, createOnce: async () => { throw Error("MUST_NOT_RECREATE"); },
      readKnown: async () => ({ outcome: complete, finalCost: { finality: "PROVISIONAL", privateBody: "must not expose" } }) };
    const result = await new ExecutionController(coordinator, proofs, provider, () => now).reconcile(owner, input.requestId, bank);
    expect(result.status).toBe("READBACK_PENDING");
    expect(result.pendingComponents).toEqual([{ component: "FINAL_COST", code: "PENDING_VERIFICATION" }]);
    expect(JSON.stringify(result)).not.toContain("must not expose");
    const p = await projection(input); expect(p.job?.verdict).toBe("ACCEPTED"); expect(p.submission?.verdict).toBe("ACCEPTED");
    expect(p.money?.state).toBe("RECEIPTED"); expect(p.month?.heldMicroUsd).toBe(amount); expect(p.month?.spentMicroUsd).toBe(0);
  });
  it("missing/zero/short liability prevents an opaque qualified claim and leaves owned records unchanged", async () => {
    await assertKnownLiabilityGate("CLAIM");
  });
  it("missing/zero/short liability prevents consumption intent and leaves owned records unchanged", async () => {
    await assertKnownLiabilityGate("BEGIN");
  });
  it("missing/zero/short liability prevents gate consumption and leaves owned records unchanged", async () => {
    await assertKnownLiabilityGate("CONSUME");
  });
  it("missing/zero/short liability prevents the fresh pre-I/O fence and leaves owned records unchanged", async () => {
    await assertKnownLiabilityGate("PRE_IO");
  });
  it("missing/zero/short liability fails the final synchronous snapshot check without record mutation", async () => {
    await assertKnownLiabilityGate("FINAL_CHECK");
  });
  it("controller calls no provider when membership disappears between consumed gate and final pre-I/O read", async () => {
    for (const shape of ["missing", "zero", "short"] as const) {
      const { input, permit } = await claimed(); let creates = 0;
      const original = (await db.doc(globalPaths.liabilities).get()).data()!;
      const before = await projection(input), baseFence = coordinator.preIoFence.bind(coordinator);
      coordinator.preIoFence = async (identity) => {
        await db.doc(globalPaths.liabilities).set({ ...original, openByOriginMonth: shape === "missing" ? {} : { "2026-10": {
          openCount: shape === "zero" ? 0 : 1, heldMicroUsd: shape === "short" ? amount - 1 : 0,
        } } });
        return baseFence(identity);
      };
      try {
        const provider: ExecutionProviderPort = { available: true, createOnce: async () => { creates++; return {}; }, readKnown: async () => ({}) };
        await expect(new ExecutionController(coordinator, proofs, provider, () => now).dispatch(permit)).rejects.toThrow("DISPATCH_UNCERTAIN");
        expect(creates).toBe(0);
        const p = await projection(input), snapshot = await coordinator.inspect(owner, input.requestId);
        expect(p.job?.state).toBe("UNKNOWN"); expect(snapshot.attempt.gateState).toBe("CONSUMED");
        expect(p.month).toEqual(before.month); expect(p.quota).toEqual(before.quota); expect(p.day).toEqual(before.day);
        expect(p.money?.amountMicroUsd).toBe(amount); expect(p.money?.finalCostMicroUsd).toBeUndefined();
      } finally { coordinator.preIoFence = baseFence; await db.doc(globalPaths.liabilities).set(original); }
    }
  });

});
