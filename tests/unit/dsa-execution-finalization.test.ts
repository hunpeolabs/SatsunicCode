import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { Firestore } from "firebase-admin/firestore";
import { ExecutionCoordinator, executionClientFingerprint } from "../../functions/src/execution/coordinator";
import { ExecutionController, type ExecutionProviderPort } from "../../functions/src/execution/controller";
import { executionIdentity, planOwnedTerminal } from "../../functions/src/execution/ledger";
import { budgetDispatchId, moneyReservationSchema, reservationFingerprint, planOwnedSettlement } from "../../functions/src/execution/budget";
import { fixtureBankDigest } from "../../functions/src/execution/json-grader";
import { JSON_COMPARISON_REVISION } from "../../packages/domain/src/execution-comparison";
import { ATOMIC_COORDINATION_OWNER } from "../../functions/src/execution/ownership";
import { ProofAuthority, metadataHash, qualifiedPolicyHash, qualifiedPolicySchema, qualificationSchema,
  attemptSchema, requirePaidAdmission, requireKnownOwnedLiability, changeLiability, requireResultIntegrity, costSchema,
  type DispatchAttempt, type ExecutionProofVerifier, type VerifiedOutcomeArtifact,
} from "../../functions/src/execution/proofs";

const sha = (letter = "a") => letter.repeat(64);
const now = Date.UTC(2026, 9, 13, 12), owner = "finalization-unit";
const input = { requestId: "550e8400-e29b-41d4-a716-446655440000", source: "inert source, never executed",
  problemRevision: "duplicate-check-v1" as const, mode: "submit" as const, language: "python" as const };
const bank = { format: "dsa-json-bank-v1" as const, problemRevision: input.problemRevision,
  comparison: "exact-json-v1" as const, comparisonRevision: JSON_COMPARISON_REVISION,
  cases: [{ caseId: "case-0001", input: { nums: [] }, expected: false }] };
const reviewed = { problemRevision: input.problemRevision, language: input.language,
  testRevision: "sha256-" + fixtureBankDigest(bank), runtimeRevision: "python-v1" };
function fixtures() {
  const job = { ...executionIdentity(owner, input, reviewed, now), coordinationOwner: ATOMIC_COORDINATION_OWNER };
  const policy = qualifiedPolicySchema.parse({ format: "v1", ownerUid: owner, requestId: input.requestId,
    payloadHash: job.payloadHash, clientFingerprint: executionClientFingerprint(owner, input), binding: job.binding,
    language: input.language, interface: "json-solve-v1", suiteDigest: fixtureBankDigest(bank), comparison: bank.comparison,
    comparisonRevision: JSON_COMPARISON_REVISION, graderRevision: "json-grader-v1", imageId: "qualified-image",
    entrypointHash: sha("a"), harnessHash: sha("b"), protocolHash: sha("c"), resourceProfileHash: sha("d"), preIoProfileHash: sha("e"),
    target: { workspace: "hunpeo97", environment: "main", app: "dsa-qualified", productionProject: "satsuniccode" },
    qualificationId: "unit-q", qualificationRevision: 1, policyRevision: sha("f"),
    verifiedAtMs: now - 1000, expiresAtMs: now + 1000, worstCostMicroUsd: 1000 });
  const qualification = qualificationSchema.parse({ format: "v1", revision: 1, status: "QUALIFIED",
    policyHash: qualifiedPolicyHash(policy), suiteDigest: policy.suiteDigest, comparisonRevision: policy.comparisonRevision,
    graderRevision: policy.graderRevision, runtimeRevision: policy.binding.runtimeRevision, imageId: policy.imageId,
    harnessHash: policy.harnessHash, protocolHash: policy.protocolHash, dispatchFromMs: now - 1000, dispatchUntilMs: now + 1000 });
  const attempt = attemptSchema.parse({ format: "v1", coordinationOwner: ATOMIC_COORDINATION_OWNER,
    ownerUid: owner, requestId: input.requestId, dispatchId: budgetDispatchId(job), attemptId: "650e8400-e29b-41d4-a716-446655440000",
    permitSecretHash: sha(), policy, dispatchQualification: qualification, policyHash: qualifiedPolicyHash(policy), claimAuthorityHash: sha(),
    originMonth: "2026-10", reservedMicroUsd: 1000, liabilityGenerationHash: sha(), claimedAtMs: now,
    gateState: "CONSUMED", gateRevision: 1, consumeStarted: true, consumedAtMs: now });
  const controls = { authority: { workspace: "hunpeo97", environment: "main", enabled: true, revision: sha(), billingMonth: "2026-10",
      verifiedAtMs: now - 1000, expiresAtMs: now + 1000, totalUsageLimitMicroUsd: 42_000_000,
      netSpendLimitMicroUsd: 12_000_000, ledgerLimitMicroUsd: 42_000_000, untrackedUsageMicroUsd: 0 },
    month: { month: "2026-10", heldMicroUsd: 1000, spentMicroUsd: 0, revision: 1, initializationEvidenceHash: sha() },
    admission: { format: "v1", revision: 1, enabled: true, overrunLatched: false },
    liabilities: { format: "v1", generationHash: sha(), revision: 1, allocationReviewRevision: 0,
      openByOriginMonth: { "2026-10": { openCount: 1, heldMicroUsd: 1000 } } },
    liabilityAuthority: { format: "v1", generationHash: sha(), coveredBillingMonth: "2026-10", coverage: "COMPLETE", externalUnknownResolved: true,
      externalEvidenceHash: sha(), clearedAllocationReviewRevision: 0, budgetAuthorityRevision: sha(), periodExpenseEvidenceHash: sha(),
      verifiedAtMs: now - 1000, expiresAtMs: now + 1000 } };
  return { job, policy, qualification, attempt, controls, integrity: { format: "v1", revision: 1, mode: "OPEN" } };
}
function artifact(a: DispatchAttempt, output = "false"): VerifiedOutcomeArtifact & {
  metadata: Extract<VerifiedOutcomeArtifact["metadata"], { kind: "COMPLETE_CASE_BUNDLE" }>;
  outputs: NonNullable<VerifiedOutcomeArtifact["outputs"]>;
} {
  const stdout = new TextEncoder().encode(output), outputs = [{ caseId: "case-0001", exitCode: 0, stdout }];
  return { metadata: { format: "v1", kind: "COMPLETE_CASE_BUNDLE", attemptId: a.attemptId,
    dispatchId: a.dispatchId, target: a.policy.target, imageId: a.policy.imageId, providerId: "sb-unit12345",
    harnessHash: a.policy.harnessHash, protocolHash: a.policy.protocolHash, artifactRef: "private/unit-artifact",
    rawByteLength: stdout.byteLength, caseCount: 1, diagnosticDigest: createHash("sha256").update("").digest("hex"), diagnosticByteLength: 0,
    byteDigest: metadataHash({ cases: outputs.map((o) => [o.caseId, o.exitCode,
      createHash("sha256").update(o.stdout).digest("hex")]), diagnosticDigest: createHash("sha256").update("").digest("hex"), diagnosticByteLength: 0 }),
    evidence: { verifier: "synthetic-unit-only", evidenceHash: sha(), evidenceRef: "private/unit-evidence", verifiedAtMs: now } }, outputs };
}
function verifier(a: DispatchAttempt, output = "false"): ExecutionProofVerifier {
  return { receipt: async () => ({ format: "v1", attemptId: a.attemptId, dispatchId: a.dispatchId, target: a.policy.target,
    imageId: a.policy.imageId, providerId: "sb-unit12345", responseIdentityHash: sha(),
    evidence: { verifier: "synthetic-unit-only", evidenceHash: sha(), evidenceRef: "private/unit-evidence", verifiedAtMs: now } }),
  outcome: async () => artifact(a, output), finalCost: async () => { throw Error("UNIT_NOT_USED"); } };
}

/** Minimal deterministic synthetic store, NOT Firestore/emulator/concurrency evidence. */
class MemoryStore {
  values = new Map<string, unknown>();
  commits = 0;
  beforeCommit?: () => void;
  doc(path: string): any { return { path, collection: (name: string) => ({ doc: (id: string) => this.doc(`${path}/${name}/${id}`) }) }; }
  async runTransaction<T>(body: (tx: any) => Promise<T>): Promise<T> {
    const writes: Array<() => void> = []; let writing = false;
    const tx = { get: async (r: { path: string }) => {
      if (writing) throw Error("UNIT_READ_AFTER_WRITE");
      const exists = this.values.has(r.path), value = structuredClone(this.values.get(r.path));
      return { exists, data: () => structuredClone(value) };
    }, set: (r: { path: string }, value: unknown, options?: { merge: boolean }) => {
      writing = true; const copy = structuredClone(value);
      writes.push(() => this.values.set(r.path, options?.merge ? { ...this.values.get(r.path) as object, ...copy as object } : copy));
    }, create: (r: { path: string }, value: unknown) => {
      writing = true; const copy = structuredClone(value);
      writes.push(() => { if (this.values.has(r.path)) throw Error("UNIT_EXISTS"); this.values.set(r.path, copy); });
    } };
    const result = await body(tx);
    this.beforeCommit?.(); this.beforeCommit = undefined;
    for (const write of writes) write(); this.commits++; return result;
  }
  asFirestore() { return this as unknown as Firestore; }
}
type StoreOptions = { verifier?: ExecutionProofVerifier; zeroProfiles?: ReadonlySet<string>; clock?: () => number };
async function admittedStore(options: StoreOptions = {}) {
  const f = fixtures(), store = new MemoryStore();
  for (const [path, value] of Object.entries({ "executionBudgetAuthority/runner-main": f.controls.authority,
    "executionBudgetMonths/2026-10": { ...f.controls.month, heldMicroUsd: 0 },
    "executionAdmissionControl/runner-main": f.controls.admission,
    "executionLiabilities/runner-main": { ...f.controls.liabilities, openByOriginMonth: {} },
    "executionLiabilityAuthority/runner-main": f.controls.liabilityAuthority,
    "executionQualifications/unit-q": f.qualification, "executionResultIntegrity/current": f.integrity })) store.values.set(path, value);
  const proofs = new ProofAuthority(options.verifier), coordinator = new ExecutionCoordinator(store.asFirestore(), options.clock ?? (() => now), proofs, options.zeroProfiles);
  await coordinator.prepareQualified(owner, input, reviewed, { concurrent: 2, daily: 4 }, 1000);
  return { ...f, store, proofs, coordinator };
}
async function preparedStore(options: StoreOptions = {}) {
  const f = await admittedStore(options), permit = await f.coordinator.claimQualified(owner, input.requestId, f.policy);
  if (!permit) throw Error("UNIT_CLAIM_FAILED");
  return { ...f, permit };
}
function providerFinalCost(a: DispatchAttempt, actualGrossMicroUsd: number) {
  return { format: "v1", origin: "PROVIDER_FINAL", attemptId: a.attemptId, dispatchId: a.dispatchId,
    target: a.policy.target, imageId: a.policy.imageId, providerId: "sb-unit12345", originalMonth: a.originMonth,
    kind: "CREATED_FINAL", actualGrossMicroUsd, currency: "USD", finality: "AUTHORITATIVE_FINAL",
    allocationPeriods: [a.originMonth], allocationEvidenceHash: sha("b"),
    evidence: { verifier: "synthetic-unit-only", verifiedAtMs: now, evidenceHash: sha(), evidenceRef: "private/unit-final-cost" } };
}
function corruptLiability(store: MemoryStore, shape: "missing" | "zero" | "short") {
  const l = store.values.get("executionLiabilities/runner-main") as { openByOriginMonth: Record<string, unknown> };
  const next = { ...l, openByOriginMonth: shape === "missing" ? {} : { "2026-10": {
    openCount: shape === "zero" ? 0 : 1, heldMicroUsd: shape === "short" ? 999 : 0,
  } } };
  store.values.set("executionLiabilities/runner-main", next); return next;
}

describe("dormant finalization source candidate; synthetic authority only; no learner execution", () => {
  it("fails closed for every missing control and preserves external UNKNOWN", () => {
    const { controls } = fixtures();
    for (const key of Object.keys(controls)) expect(() => requirePaidAdmission({ ...controls, [key]: undefined }, now)).toThrow();
    expect(() => requirePaidAdmission({ ...controls, liabilityAuthority: { ...controls.liabilityAuthority, externalUnknownResolved: false } }, now)).toThrow();
    expect(() => requirePaidAdmission({ ...controls, admission: { ...controls.admission, overrunLatched: true,
      firstOverrunIncidentRef: "executionCostIncidents/first" } }, now)).toThrow("ADMISSION_DISABLED");
  });
  it("checks all cross-period, generation, freshness, expense-review and held-membership barriers", () => {
    const { controls: c } = fixtures();
    expect(requirePaidAdmission(c, now).month.heldMicroUsd).toBe(1000);
    for (const liabilityAuthority of [{ ...c.liabilityAuthority, expiresAtMs: now },
      { ...c.liabilityAuthority, generationHash: sha("b") }, { ...c.liabilityAuthority, clearedAllocationReviewRevision: 1 },
      { ...c.liabilityAuthority, budgetAuthorityRevision: sha("b") }, { ...c.liabilityAuthority, coveredBillingMonth: "2026-11" }])
      expect(() => requirePaidAdmission({ ...c, liabilityAuthority }, now)).toThrow();
    for (const origin of ["2026-09", "2026-11"]) expect(() => requirePaidAdmission({ ...c, liabilities: {
      ...c.liabilities, openByOriginMonth: { ...c.liabilities.openByOriginMonth, [origin]: { openCount: 1, heldMicroUsd: 1 } },
    } }, now)).toThrow("PRIOR_OR_FUTURE_LIABILITY");
    expect(() => requirePaidAdmission({ ...c, month: { ...c.month, heldMicroUsd: 999 } }, now)).toThrow("UNACCOUNTED_OWNED_HOLD");
  });
  it("cannot drop months, underflow a liability or extend external coverage through routine transitions", () => {
    const { controls: c } = fixtures();
    const removed = changeLiability(c.liabilities, sha(), "2026-10", 1000, -1, true);
    expect(removed.openByOriginMonth["2026-10"]).toEqual({ openCount: 0, heldMicroUsd: 0 });
    expect(removed.allocationReviewRevision).toBe(1);
    expect(() => changeLiability(removed, sha(), "2026-10", 1000, -1)).toThrow();
    expect(() => changeLiability(c.liabilities, sha("b"), "2026-10", 1000, -1)).toThrow();
    const full = { ...c.liabilities, openByOriginMonth: Object.fromEntries(Array.from({ length: 24 }, (_, i) =>
      [`${2020 + Math.floor(i / 12)}-${String(i % 12 + 1).padStart(2, "0")}`, { openCount: 0, heldMicroUsd: 0 }])) };
    expect(() => changeLiability(full, sha(), "2026-10", 1, 1)).toThrow();
    expect(c.liabilityAuthority.verifiedAtMs).toBe(now - 1000);
  });
  it("default verifier and forged/copied/cross-authority handles never authenticate", async () => {
    const f = fixtures(), p = new ProofAuthority();
    await expect(p.verifyReceipt({ verdict: "ACCEPTED" }, f.attempt)).rejects.toThrow("PROOF_VERIFIER_UNAVAILABLE");
    expect(() => p.read({} as never)).toThrow("UNAUTHENTICATED_PROOF_HANDLE");
    const trusted = new ProofAuthority(verifier(f.attempt)), h = await trusted.verifyOutcome({}, f.attempt);
    expect(() => p.read(h)).toThrow(); expect(() => trusted.read({ ...h })).toThrow();
  });
  it("authenticates exact native byte artifacts and grades complete correct/wrong/invalid JSON independently", async () => {
    const f = fixtures(), running = { ...f.job, state: "DISPATCHING" as const, revision: 1 };
    for (const [output, verdict] of [["false", "ACCEPTED"], ["true", "WRONG_ANSWER"], ["NaN", "RUNTIME_ERROR"]]) {
      const p = new ProofAuthority(verifier(f.attempt, output)), h = await p.verifyOutcome({}, f.attempt);
      const c = p.read(p.grade(h, running, f.attempt, f.integrity, f.qualification, bank));
      expect(c.kind).toBe("CERTIFICATE");
      if (c.kind === "CERTIFICATE") expect(c.data.result).toEqual({ kind: "EVALUATED", verdict });
    }
  });
  it("does not coerce partial bundles, duplicate cases or native JSON summaries into learner failures", async () => {
    const f = fixtures(), v = verifier(f.attempt), data = artifact(f.attempt);
    const partial = new ProofAuthority({ ...v, outcome: async () => ({ ...data, outputs: [] }) });
    await expect(partial.verifyOutcome({}, f.attempt)).rejects.toThrow("INCOMPLETE_CASE_BUNDLE");
    const p = new ProofAuthority(v), h = await p.verifyOutcome({}, f.attempt);
    const nativePolicy = { ...f.policy, interface: "js-semantics-v1" as const };
    const nativeAttempt = { ...f.attempt, policy: nativePolicy, policyHash: qualifiedPolicyHash(nativePolicy) };
    const q = { ...f.qualification, policyHash: nativeAttempt.policyHash };
    expect(() => p.grade(h, { ...f.job, state: "DISPATCHING" }, nativeAttempt, f.integrity, q, bank)).toThrow();
  });
  it("maps only authenticated definite compile/runtime/time/memory phase failures to learner verdicts", async () => {
    const f = fixtures(), base = artifact(f.attempt).metadata;
    for (const category of ["COMPILE_ERROR", "RUNTIME_ERROR", "TIME_LIMIT", "MEMORY_LIMIT"] as const) {
      const metadata = { format: "v1" as const, kind: "AUTHENTICATED_PHASE_FAILURE" as const,
        origin: "PROVIDER_EXECUTION" as const, attemptId: base.attemptId, dispatchId: base.dispatchId,
        target: base.target, imageId: base.imageId, providerId: base.providerId,
        harnessHash: base.harnessHash, protocolHash: base.protocolHash, evidence: base.evidence,
        phase: category === "COMPILE_ERROR" ? "COMPILE" as const : "EXECUTE" as const,
        category, terminalProofHash: sha("f") };
      const p = new ProofAuthority({ ...verifier(f.attempt), outcome: async () => ({ metadata }) });
      const h = await p.verifyOutcome({}, f.attempt), c = p.read(p.grade(h,
        { ...f.job, state: "DISPATCHING", revision: 1 }, f.attempt, f.integrity, f.qualification, undefined));
      if (c.kind !== "CERTIFICATE") throw Error("UNIT_CERTIFICATE");
      expect(c.data.result).toEqual({ kind: "EVALUATED", verdict: category });
    }
  });
  it("checks integrity on result acceptance while dispatch-window expiry does not expire genuine results", async () => {
    const f = fixtures(), p = new ProofAuthority(verifier(f.attempt));
    const h = await p.verifyOutcome({}, f.attempt), c = p.read(p.grade(h, { ...f.job, state: "DISPATCHING", revision: 1 },
      f.attempt, f.integrity, f.qualification, bank));
    if (c.kind !== "CERTIFICATE") throw Error("UNIT_CERTIFICATE");
    expect(() => requireResultIntegrity(c.data, f.attempt, f.integrity, f.qualification)).not.toThrow();
    expect(() => requireResultIntegrity(c.data, f.attempt, { ...f.integrity, revision: 2 }, f.qualification)).toThrow();
    expect(() => requireResultIntegrity(c.data, f.attempt, f.integrity, { ...f.qualification, status: "REVOKED" })).toThrow();
    const lateJob = planOwnedTerminal({ ...f.job, state: "DISPATCHING", revision: 1 }, c.data.result, now + 10_000);
    expect(lateJob.job.verdict).toBe("ACCEPTED");
  });
  it("retains exact gross overrun and separates financial finality from progress", () => {
    const f = fixtures(), identity = { payloadHash: f.job.payloadHash, binding: f.job.binding,
      month: "2026-10", createdAtMs: now, amountMicroUsd: 1000, coordinationOwner: ATOMIC_COORDINATION_OWNER };
    const reservation = moneyReservationSchema.parse({ ...identity, dispatchId: budgetDispatchId(f.job),
      fingerprint: reservationFingerprint(identity), ownerUid: owner, requestId: input.requestId,
      state: "DISPATCHING", changedAtMs: now, authorityRevision: sha() });
    const cost = { actualGrossMicroUsd: 1001, evidenceHash: sha("b"), kind: "CREATED_FINAL" as const, providerId: "sb-unit12345" };
    const settled = planOwnedSettlement(reservation, f.controls.month, cost, now);
    expect(settled.overrun).toBe(true); expect(settled.month.spentMicroUsd).toBe(1001);
    expect(settled.month.heldMicroUsd).toBe(0);
    expect(planOwnedSettlement(settled.reservation, settled.month, cost, now).replay).toBe(true);
    expect(() => planOwnedSettlement(settled.reservation, settled.month, { ...cost, actualGrossMicroUsd: 1002 }, now)).toThrow("CONFLICTING_FINAL_COST");
    expect(f.job.state).toBe("PREPARED");
    expect(() => costSchema.parse({ origin: "PROVIDER_FINAL", kind: "NOT_CREATED_FINAL", actualGrossMicroUsd: 0 })).toThrow();
  });
  it("authenticated final noncreation can cost money, has no invented receipt and never awards progress", async () => {
    const initial = fixtures(), v: ExecutionProofVerifier = { ...verifier(initial.attempt), finalCost: async (raw) => costSchema.parse(raw) };
    const f = await preparedStore({ verifier: v }), identity = f.coordinator.takePermit(f.permit);
    await f.coordinator.beginConsume(identity); const a = await f.coordinator.consumeGate(identity);
    const raw = { format: "v1", origin: "PROVIDER_FINAL", attemptId: a.attemptId, dispatchId: a.dispatchId,
      target: a.policy.target, imageId: a.policy.imageId, originalMonth: a.originMonth,
      kind: "NOT_CREATED_FINAL", actualGrossMicroUsd: 317, currency: "USD", finality: "AUTHORITATIVE_FINAL",
      allocationPeriods: [a.originMonth], allocationEvidenceHash: sha("b"),
      evidence: { verifier: "synthetic-unit-only", verifiedAtMs: now, evidenceHash: sha(), evidenceRef: "private/noncreation" } };
    const controller = new ExecutionController(f.coordinator, f.proofs);
    const completed = await controller.finalizeCost(owner, input.requestId, raw);
    expect(completed.terminal?.status).toBe("COMMITTED");
    const snapshot = await f.coordinator.inspect(owner, input.requestId);
    expect(snapshot.job.state).toBe("FAILED_INFRA"); expect(snapshot.job.verdict).toBeUndefined();
    expect(snapshot.money.providerId).toBeUndefined(); expect(snapshot.money.finalCostMicroUsd).toBe(317);
    expect(f.store.values.has(`users/${owner}/submissions/${input.requestId}`)).toBe(false);
    expect(f.store.values.has(`users/${owner}/verifiedProgress/${input.problemRevision}`)).toBe(false);
    const costHandle = await f.proofs.verifyFinalCost(raw, a), derived = f.proofs.read(f.proofs.noncreationOutcome(costHandle, a));
    if (derived.kind !== "OUTCOME") throw Error("UNIT_NONCREATION");
    const metadata = derived.data;
    // Present the matching derived proof through a generic verifier, rather than the unrelated fixed-attempt fixture.
    const generic = new ProofAuthority({ ...v, outcome: async () => ({ metadata }) });
    await expect(generic.verifyOutcome({ metadata }, a)).rejects.toThrow("INVALID_PHASE_PROOF");
    expect(() => f.proofs.noncreationOutcome(costHandle, { ...a, attemptId: "750e8400-e29b-41d4-a716-446655440000" })).toThrow("PROOF_ASSOCIATION_MISMATCH");
    expect(() => f.proofs.noncreationOutcome({} as never, a)).toThrow("UNAUTHENTICATED_PROOF_HANDLE");
  });
  it("duplicate case association and invalid UTF8 are distinct from authenticated complete correctness", async () => {
    const f = fixtures(), data = artifact(f.attempt), v = verifier(f.attempt);
    const outputs = [data.outputs![0]!, data.outputs![0]!];
    const duplicate = new ProofAuthority({ ...v, outcome: async () => ({ metadata: { ...data.metadata,
      kind: "COMPLETE_CASE_BUNDLE", caseCount: 2, rawByteLength: 10,
      byteDigest: metadataHash({ cases: outputs.map((o) => [o.caseId, o.exitCode, createHash("sha256").update(o.stdout).digest("hex")]),
        diagnosticDigest: data.metadata.diagnosticDigest, diagnosticByteLength: 0 }) }, outputs }) });
    const dup = await duplicate.verifyOutcome({}, f.attempt);
    expect(() => duplicate.grade(dup, { ...f.job, state: "DISPATCHING", revision: 1 }, f.attempt, f.integrity, f.qualification, bank)).toThrow("GRADING_REJECTED");
    const badBytes = new Uint8Array([0xff]);
    const invalid = new ProofAuthority({ ...v, outcome: async () => ({ metadata: { ...data.metadata, kind: "COMPLETE_CASE_BUNDLE",
      rawByteLength: 1, byteDigest: metadataHash({ cases: [["case-0001", 0, createHash("sha256").update(badBytes).digest("hex")]],
        diagnosticDigest: data.metadata.diagnosticDigest, diagnosticByteLength: 0 }) },
      outputs: [{ caseId: "case-0001", exitCode: 0, stdout: badBytes }] }) });
    const invalidHandle = await invalid.verifyOutcome({}, f.attempt);
    const c = invalid.read(invalid.grade(invalidHandle, { ...f.job, state: "DISPATCHING", revision: 1 }, f.attempt, f.integrity, f.qualification, bank));
    if (c.kind !== "CERTIFICATE") throw Error("UNIT_CERTIFICATE");
    expect(c.data.result).toEqual({ kind: "EVALUATED", verdict: "RUNTIME_ERROR" });
  });
  it("accepts the abstract256-case/64KiB combined boundary and rejects one extra byte", async () => {
    const f = fixtures(), expected = "x".repeat(238);
    const cases = Array.from({ length: 256 }, (_, i) => ({ caseId: `case-${String(i + 1).padStart(4, "0")}`, input: i, expected }));
    const largeBank = { ...bank, cases }, suiteDigest = fixtureBankDigest(largeBank);
    const j = { ...executionIdentity(owner, input, { ...reviewed, testRevision: "sha256-" + suiteDigest }, now), state: "DISPATCHING" as const, revision: 1 };
    const p = { ...f.policy, payloadHash: j.payloadHash, binding: j.binding, suiteDigest };
    const q = { ...f.qualification, policyHash: qualifiedPolicyHash(p), suiteDigest };
    const a = { ...f.attempt, policy: p, policyHash: qualifiedPolicyHash(p), dispatchQualification: q };
    const outputs = cases.map((c) => ({ caseId: c.caseId, exitCode: 0, stdout: new TextEncoder().encode(JSON.stringify(c.expected)) }));
    const diagnosticDigest = createHash("sha256").update("d".repeat(4096)).digest("hex");
    const metadata = { ...artifact(a).metadata, caseCount: 256, rawByteLength: 65536, diagnosticByteLength: 4096, diagnosticDigest,
      byteDigest: metadataHash({ cases: outputs.map((o) => [o.caseId, 0, createHash("sha256").update(o.stdout).digest("hex")]), diagnosticDigest, diagnosticByteLength: 4096 }) };
    const authority = new ProofAuthority({ ...verifier(a), outcome: async () => ({ metadata, outputs }) });
    const h = await authority.verifyOutcome({}, a), c = authority.read(authority.grade(h, j, a, f.integrity, q, largeBank));
    if (c.kind !== "CERTIFICATE") throw Error("UNIT_CERTIFICATE");
    expect(c.data.result).toEqual({ kind: "EVALUATED", verdict: "ACCEPTED" });
    const oversized = new ProofAuthority({ ...verifier(a), outcome: async () => ({ metadata: { ...metadata, rawByteLength: 65537 }, outputs }) });
    await expect(oversized.verifyOutcome({}, a)).rejects.toThrow();
  });
  it("opaque permit cannot be serialized, replayed, or recovered from a restarted coordinator", async () => {
    const f = await preparedStore();
    expect(JSON.stringify(f.permit)).toBe("{}");
    expect(() => f.coordinator.takePermit(JSON.parse(JSON.stringify(f.permit)))).toThrow();
    const restarted = new ExecutionCoordinator(f.store.asFirestore(), () => now);
    expect(() => restarted.takePermit(f.permit)).toThrow();
    f.coordinator.takePermit(f.permit);
    expect(() => f.coordinator.takePermit(f.permit)).toThrow("INVALID_OR_CONSUMED_PERMIT");
    expect(await f.coordinator.claimQualified(owner, input.requestId, f.policy)).toBeNull();
  });
  it("unavailable controller never invokes provider and retains money without a qualified zero profile", async () => {
    const f = await preparedStore(), controller = new ExecutionController(f.coordinator, f.proofs);
    await expect(controller.dispatch(f.permit)).rejects.toThrow("PROVIDER_PORT_UNAVAILABLE");
    expect((await f.coordinator.inspect(owner, input.requestId)).job.state).toBe("FAILED_INFRA");
    expect((await f.coordinator.inspect(owner, input.requestId)).money.state).toBe("UNKNOWN");
  });
  it("controller makes exactly one create call, persists receipt, and never retries an ambiguous RPC", async () => {
    for (const fail of [false, true]) {
      const initial = fixtures();
      const dynamicVerifier: ExecutionProofVerifier = { ...verifier(initial.attempt),
        receipt: async (_raw, a) => verifier(a).receipt({}, a) };
      const f = await preparedStore({ verifier: dynamicVerifier }); let calls = 0, reads = 0;
      const provider: ExecutionProviderPort = { available: true, createOnce: async () => {
        calls++; if (fail) throw Error("SYNTHETIC_AMBIGUOUS_RPC"); return {};
      }, readKnown: async () => { reads++; return {}; } };
      const controller = new ExecutionController(f.coordinator, f.proofs, provider, () => now);
      if (fail) await expect(controller.dispatch(f.permit)).rejects.toThrow("DISPATCH_UNCERTAIN");
      else await controller.dispatch(f.permit);
      await expect(controller.dispatch(f.permit)).rejects.toThrow("INVALID_OR_CONSUMED_PERMIT");
      expect(calls).toBe(1); expect(reads).toBe(0);
      const snapshot = await f.coordinator.inspect(owner, input.requestId);
      expect(snapshot.attempt.gateState).toBe("CONSUMED");
      expect(snapshot.money.state).toBe(fail ? "UNKNOWN" : "RECEIPTED");
      const recovered = await controller.reconcile(owner, input.requestId, bank);
      expect(recovered.status).toBe(fail ? "UNKNOWN" : "READBACK_COMPLETE");
      expect(calls).toBe(1); expect(reads).toBe(fail ? 0 : 1);
    }
  });
  it("confirmed unconsumed abort can settle zero only under an explicitly allowlisted profile", async () => {
    const f = await preparedStore({ zeroProfiles: new Set([sha("e")]) });
    const aborted = await f.coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST");
    expect(aborted.settledZero).toBe(true);
    expect((await f.coordinator.inspect(owner, input.requestId)).money.finalCostMicroUsd).toBe(0);
    expect((await f.coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST")).replay).toBe(true);
    const exposure = f.store.values.get("executionLiabilities/runner-main") as { openByOriginMonth: Record<string, unknown> };
    expect(exposure.openByOriginMonth["2026-10"]).toEqual({ openCount: 0, heldMicroUsd: 0 });
    const controller = new ExecutionController(f.coordinator, f.proofs, { available: true,
      createOnce: async () => { throw Error("MUST_NOT_CREATE"); }, readKnown: async () => ({}) });
    await expect(controller.dispatch(f.permit)).rejects.toThrow("DISPATCH_UNCERTAIN");
  });
  it("durable consumption intent prevents local-zero recovery after gate acknowledgement uncertainty", async () => {
    const f = await preparedStore({ zeroProfiles: new Set([sha("e")]) });
    const identity = f.coordinator.takePermit(f.permit);
    await f.coordinator.beginConsume(identity);
    await expect(f.coordinator.abortUnconsumed(owner, input.requestId, "PERMIT_LOST")).rejects.toThrow("LOCAL_ABORT_NOT_PROVEN");
    await f.coordinator.consumeGate(identity);
    await f.coordinator.markUnknown(owner, input.requestId);
    await expect(f.coordinator.abortUnconsumed(owner, input.requestId, "LOCAL_AUTHORITY_DENIED")).rejects.toThrow("LOCAL_ABORT_NOT_PROVEN");
    expect((await f.coordinator.inspect(owner, input.requestId)).money.amountMicroUsd).toBe(1000);
  });
  it("isolates bad receipt/outcome from valid overrun cost and replay, with bounded sanitized pending components", async () => {
    for (const badReceipt of [false, true]) {
      let wall = now, reads = 0, creates = 0;
      const dynamic: ExecutionProofVerifier = {
        receipt: async (raw, a) => { if (raw === "bad-receipt") throw Error("private receipt body"); return verifier(a).receipt({}, a); },
        outcome: async (_raw, a) => ({ ...artifact(a), outputs: [] }), finalCost: async (raw) => costSchema.parse(raw),
      };
      const f = await preparedStore({ verifier: dynamic, clock: () => wall });
      let rawCost: ReturnType<typeof providerFinalCost>;
      const provider: ExecutionProviderPort = { available: true, createOnce: async ({ attempt }) => {
        creates++; rawCost = providerFinalCost(attempt, 1001); return {};
      }, readKnown: async () => { reads++; return { ...(badReceipt ? { receipt: "bad-receipt" } : {}), outcome: {}, finalCost: rawCost! }; } };
      const controller = new ExecutionController(f.coordinator, f.proofs, provider, () => wall);
      await controller.dispatch(f.permit);
      const first = await controller.reconcile(owner, input.requestId, bank);
      expect(first.status).toBe("READBACK_PENDING");
      expect(first.pendingComponents.map((p) => p.component)).toEqual(badReceipt ? ["RECEIPT", "OUTCOME"] : ["OUTCOME"]);
      expect(first.pendingComponents.every((p) => p.code === "PENDING_VERIFICATION")).toBe(true);
      expect(JSON.stringify(first)).not.toContain("private receipt body");
      const snapshot = await f.coordinator.inspect(owner, input.requestId);
      expect(snapshot.job.state).toBe("UNKNOWN"); expect(snapshot.job.verdict).toBeUndefined();
      expect(snapshot.money.state).toBe("SETTLED"); expect(snapshot.money.finalCostMicroUsd).toBe(1001);
      expect(f.store.values.get("executionBudgetMonths/2026-10")).toMatchObject({ heldMicroUsd: 0, spentMicroUsd: 1001 });
      expect(f.store.values.get("executionAdmissionControl/runner-main")).toMatchObject({ overrunLatched: true });
      expect(f.store.values.get("executionLiabilities/runner-main")).toMatchObject({ openByOriginMonth: { "2026-10": { openCount: 0, heldMicroUsd: 0 } } });
      expect(f.store.values.get(`executionOwners/${owner}`)).toMatchObject({ active: 1 });
      expect(f.store.values.has(`users/${owner}/submissions/${input.requestId}`)).toBe(false);
      const beforeReplay = structuredClone([...f.store.values.entries()].filter(([p]) => !p.startsWith("executionReadLeases/")));
      wall += 16_001;
      const replay = await controller.reconcile(owner, input.requestId, bank);
      expect(replay.status).toBe("READBACK_PENDING"); expect(replay.pendingComponents.length).toBeLessThanOrEqual(4);
      expect([...f.store.values.entries()].filter(([p]) => !p.startsWith("executionReadLeases/"))).toEqual(beforeReplay);
      expect(creates).toBe(1); expect(reads).toBe(2);
    }
  });
  it("a bad independent cost cannot suppress a valid outcome or pretend the billing hold settled", async () => {
    const f = await preparedStore({ verifier: { receipt: async (_raw, a) => verifier(a).receipt({}, a),
      outcome: async (_raw, a) => artifact(a), finalCost: async () => { throw Error("private cost body"); } } });
    const provider: ExecutionProviderPort = { available: true, createOnce: async () => ({}),
      readKnown: async () => ({ outcome: {}, finalCost: {} }) };
    const controller = new ExecutionController(f.coordinator, f.proofs, provider, () => now);
    await controller.dispatch(f.permit); const result = await controller.reconcile(owner, input.requestId, bank);
    expect(result.status).toBe("READBACK_PENDING");
    expect(result.pendingComponents).toEqual([{ component: "FINAL_COST", code: "PENDING_VERIFICATION" }]);
    expect(JSON.stringify(result)).not.toContain("private cost body");
    const snapshot = await f.coordinator.inspect(owner, input.requestId);
    expect(snapshot.job.verdict).toBe("ACCEPTED"); expect(snapshot.money.state).toBe("RECEIPTED");
    expect(f.store.values.get("executionBudgetMonths/2026-10")).toMatchObject({ heldMicroUsd: 1000, spentMicroUsd: 0 });
  });
  it("noncreation terminal-integrity failure reports pending projection while preserving factual settlement success", async () => {
    const f = await preparedStore({ verifier: { ...verifier(fixtures().attempt), finalCost: async (raw) => costSchema.parse(raw) } });
    const identity = f.coordinator.takePermit(f.permit); await f.coordinator.beginConsume(identity); const a = await f.coordinator.consumeGate(identity);
    f.store.values.set("executionResultIntegrity/current", { format: "v1", revision: 2, mode: "QUARANTINED" });
    const raw = { ...providerFinalCost(a, 317), kind: "NOT_CREATED_FINAL", providerId: undefined };
    Reflect.deleteProperty(raw, "providerId");
    const result = await new ExecutionController(f.coordinator, f.proofs).finalizeCost(owner, input.requestId, raw);
    expect(result.settlement.replay).toBe(false); expect(result.terminal?.status).toBe("PENDING_VERIFICATION");
    const snapshot = await f.coordinator.inspect(owner, input.requestId);
    expect(snapshot.money.finalCostMicroUsd).toBe(317); expect(snapshot.job.verdict).toBeUndefined();
    expect(f.store.values.has(`users/${owner}/verifiedProgress/${input.problemRevision}`)).toBe(false);
  });
  it("missing/zero/short known liability fails each of the five qualified gates without changing owned records", async () => {
    for (const stage of ["CLAIM", "BEGIN", "CONSUME", "PRE_IO", "FINAL_CHECK"] as const) {
      for (const shape of ["missing", "zero", "short"] as const) {
        const f = await admittedStore();
        let identity: ReturnType<ExecutionCoordinator["takePermit"]> | undefined;
        let fence: Awaited<ReturnType<ExecutionCoordinator["preIoFence"]>> | undefined;
        if (stage !== "CLAIM") {
          const permit = await f.coordinator.claimQualified(owner, input.requestId, f.policy);
          if (!permit) throw Error("UNIT_CLAIM_FAILED"); identity = f.coordinator.takePermit(permit);
          if (stage !== "BEGIN") await f.coordinator.beginConsume(identity);
          if (stage === "PRE_IO" || stage === "FINAL_CHECK") await f.coordinator.consumeGate(identity);
          if (stage === "FINAL_CHECK") fence = await f.coordinator.preIoFence(identity);
        }
        const bad = corruptLiability(f.store, shape);
        if (fence) fence.raw.liabilities = bad;
        const before = structuredClone([...f.store.values.entries()]);
        if (stage === "CLAIM") await expect(f.coordinator.claimQualified(owner, input.requestId, f.policy)).rejects.toThrow("KNOWN_LIABILITY_MISSING");
        if (stage === "BEGIN") await expect(f.coordinator.beginConsume(identity!)).rejects.toThrow("KNOWN_LIABILITY_MISSING");
        if (stage === "CONSUME") await expect(f.coordinator.consumeGate(identity!)).rejects.toThrow("KNOWN_LIABILITY_MISSING");
        if (stage === "PRE_IO") await expect(f.coordinator.preIoFence(identity!)).rejects.toThrow("KNOWN_LIABILITY_MISSING");
        if (stage === "FINAL_CHECK") expect(() => f.coordinator.validatePreIo(fence!)).toThrow("KNOWN_LIABILITY_MISSING");
        expect([...f.store.values.entries()]).toEqual(before);
        expect(() => requireKnownOwnedLiability(bad, sha(), { originMonth: "2026-10", reservedMicroUsd: 1000 })).toThrow();
      }
    }
  });
  it("controller never creates when the known liability disappears immediately before the pre-I/O fence", async () => {
    for (const shape of ["missing", "zero", "short"] as const) {
      const f = await preparedStore(); let creates = 0;
      const fence = f.coordinator.preIoFence.bind(f.coordinator);
      f.coordinator.preIoFence = async (identity) => { corruptLiability(f.store, shape); return fence(identity); };
      const controller = new ExecutionController(f.coordinator, f.proofs, { available: true,
        createOnce: async () => { creates++; return {}; }, readKnown: async () => ({}) });
      await expect(controller.dispatch(f.permit)).rejects.toThrow("DISPATCH_UNCERTAIN");
      expect(creates).toBe(0);
      const snapshot = await f.coordinator.inspect(owner, input.requestId);
      expect(snapshot.job.state).toBe("UNKNOWN"); expect(snapshot.attempt.gateState).toBe("CONSUMED");
      expect(snapshot.money.state).toBe("UNKNOWN");
      expect(f.store.values.get("executionBudgetMonths/2026-10")).toMatchObject({ heldMicroUsd: 1000, spentMicroUsd: 0 });
    }
  });

});
