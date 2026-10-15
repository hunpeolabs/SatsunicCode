import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { deleteApp, initializeApp, type App } from "firebase-admin/app";
import { getFirestore, type Firestore, type DocumentReference, type Transaction } from "firebase-admin/firestore";
import { ExecutionCoordinator } from "../../functions/src/execution/coordinator";
import { budgetDispatchId, ExecutionMoneyLedger, moneyReservationSchema, reservationFingerprint, type BudgetAuthority } from "../../functions/src/execution/budget";
import { executionIdentity, ExecutionLedger, storedExecutionJob } from "../../functions/src/execution/ledger";
import { ATOMIC_COORDINATION_OWNER } from "../../functions/src/execution/ownership";

// Operator must allocate an isolated emulator and set BOTH variables explicitly.
// Never fall back to a default endpoint or the known shared8080 runtime.
const allocatedEmulatorHost = process.env.DSA_COORDINATOR_EMULATOR_HOST;
const endpoint = allocatedEmulatorHost?.match(/^(127\.0\.0\.1|\[::1\]|(?:\d{1,3}\.){3}\d{1,3}):([1-9]\d{0,4})$/);
const host = endpoint?.[1], port = Number(endpoint?.[2]);
const rawOctets = host?.split(".");
const octets = host?.split(".").map(Number);
const privateV4 = octets?.length === 4 && octets.every((n, index) =>
  n >= 0 && n <= 255 && String(n) === rawOctets?.[index]) &&
  (octets[0] === 10 || (octets[0] === 192 && octets[1] === 168) ||
    (octets[0] === 172 && octets[1]! >= 16 && octets[1]! <= 31));
if (!endpoint || port > 65535 || port === 8080 ||
    !(host === "127.0.0.1" || host === "[::1]" || privateV4) ||
    process.env.FIRESTORE_EMULATOR_HOST !== allocatedEmulatorHost)
  throw Error("Explicit allocated private demo Firestore emulator required; shared8080 forbidden");
let app: App, db: Firestore, coordinator: ExecutionCoordinator;
let now: number, authority: BudgetAuthority, allocated: Map<string, DocumentReference>;
const owner = "coordinator-owner";
const authorityPath = "executionBudgetAuthority/runner-main";
const monthPath = "executionBudgetMonths/2026-10";
const policy = { problemRevision: "duplicate-check-v1" as const, language: "python" as const, testRevision: "tests-v1", runtimeRevision: "python-v1" };
const limits = { concurrent: 2, daily: 4 };
const amount = 1000;
function track(path: string) {
  const ref = db.doc(path);
  allocated.set(path, ref);
  return ref;
}
function request() {
  const input = { requestId: crypto.randomUUID(), source: "never executed", problemRevision: policy.problemRevision, language: policy.language, mode: "submit" as const };
  const dispatchId = budgetDispatchId({ ownerUid: owner, requestId: input.requestId });
  track(`executionOwners/${owner}/jobs/${input.requestId}`);
  track(`executionPayloads/${dispatchId}`);
  track(`executionBudgetDispatches/${dispatchId}`);
  return input;
}
function refs(input: ReturnType<typeof request>) {
  const dispatchId = budgetDispatchId({ ownerUid: owner, requestId: input.requestId });
  return {
    job: db.doc(`executionOwners/${owner}/jobs/${input.requestId}`),
    payload: db.doc(`executionPayloads/${dispatchId}`),
    money: db.doc(`executionBudgetDispatches/${dispatchId}`),
    quota: db.doc(`executionOwners/${owner}`),
    day: db.doc(`executionOwners/${owner}/days/2026-10-13`),
    month: db.doc(monthPath),
  };
}
async function state(input: ReturnType<typeof request>) {
  const r = refs(input);
  const [job, money, quota, month, payload, day] = await Promise.all([
    r.job.get(), r.money.get(), r.quota.get(), r.month.get(), r.payload.get(), r.day.get(),
  ]);
  return { job: job.data(), money: money.data(), quota: quota.data(), month: month.data(), payload: payload.data(), day: day.data() };
}
beforeEach(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST !== allocatedEmulatorHost)
    throw Error("Allocated emulator binding changed");
  now = Date.UTC(2026, 9, 13, 12);
  const projectId = `demo-dsa-coord-${crypto.randomUUID().slice(0, 8)}`;
  if (!projectId.startsWith("demo-dsa-coord-")) throw Error("Disposable demo project required");
  app = initializeApp({ projectId }, projectId);
  db = getFirestore(app);
  allocated = new Map();
  coordinator = new ExecutionCoordinator(db, () => now);
  authority = {
    workspace: "hunpeo97", environment: "main", enabled: true, revision: "a".repeat(64),
    billingMonth: "2026-10", verifiedAtMs: now - 1000, expiresAtMs: now + 10000,
    totalUsageLimitMicroUsd: 42_000_000, netSpendLimitMicroUsd: 12_000_000,
    ledgerLimitMicroUsd: 42_000_000, untrackedUsageMicroUsd: 0,
  };
  track(`executionOwners/${owner}`);
  track(`executionOwners/${owner}/days/2026-10-13`);
  const batch = db.batch();
  batch.set(track(authorityPath), authority);
  batch.set(track(monthPath), { month: "2026-10", heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: "b".repeat(64) });
  await batch.commit();
});
afterEach(async () => {
  // Only explicit fixture refs in this test's dedicated demo project; no reset/reseed/list/delete sweep.
  const batch = db.batch();
  for (const ref of allocated.values()) batch.delete(ref);
  await batch.commit();
  await db.terminate();
  await deleteApp(app);
});

describe("atomic dormant execution preparation on allocated demo Firestore; no provider", () => {
  it("concurrent retries create all related documents once, retain the original identity, and reject changed input", async () => {
    const input = request();
    const results = await Promise.all(Array.from({ length: 6 }, () => coordinator.prepare(owner, input, policy, limits, amount)));
    expect(new Set(results.map((j) => j.createdAtMs)).size).toBe(1);
    const before = await state(input);
    expect(before.job?.state).toBe("PREPARED");
    expect(before.quota?.active).toBe(1);
    expect(before.day?.count).toBe(1);
    expect(before.month?.heldMicroUsd).toBe(amount);
    expect(before.payload?.source).toBe(input.source);
    now += 50;
    await coordinator.prepare(owner, input, { ...policy, runtimeRevision: "python-v2" }, { concurrent: 1, daily: 1 }, amount * 2);
    expect(await state(input)).toEqual(before);
    await expect(coordinator.prepare(owner, { ...input, source: "changed" }, policy, limits, amount)).rejects.toThrow("REQUEST_CONFLICT");
    expect(await state(input)).toEqual(before);
  });
  it("budget denial and quota denial leave no partial job/payload/money or counters", async () => {
    const input = request();
    await db.doc(authorityPath).update({ netSpendLimitMicroUsd: amount - 1 });
    await expect(coordinator.prepare(owner, input, policy, limits, amount)).rejects.toThrow("MONTHLY_BUDGET_EXCEEDED");
    let current = await state(input);
    expect(current.job).toBeUndefined(); expect(current.payload).toBeUndefined(); expect(current.money).toBeUndefined();
    expect(current.quota).toBeUndefined(); expect(current.day).toBeUndefined(); expect(current.month?.heldMicroUsd).toBe(0);
    await db.doc(authorityPath).set(authority);
    await coordinator.prepare(owner, input, policy, { concurrent: 1, daily: 4 }, amount);
    const rejected = request();
    await expect(coordinator.prepare(owner, rejected, policy, { concurrent: 1, daily: 4 }, amount)).rejects.toThrow("QUOTA_EXCEEDED");
    current = await state(rejected);
    expect(current.job).toBeUndefined(); expect(current.money).toBeUndefined(); expect(current.payload).toBeUndefined();
    expect(current.quota?.active).toBe(1); expect(current.day?.count).toBe(1); expect(current.month?.heldMicroUsd).toBe(amount);
  });
  it("requires an initialized month and enforces shared monthly capacity across requests", async () => {
    const input = request();
    await db.doc(monthPath).delete();
    await expect(coordinator.prepare(owner, input, policy, limits, amount)).rejects.toThrow("BUDGET_NOT_INITIALIZED");
    expect((await state(input)).job).toBeUndefined();
    await db.doc(monthPath).set({ month: "2026-10", heldMicroUsd: 0, spentMicroUsd: 0, revision: 0, initializationEvidenceHash: "b".repeat(64) });
    await db.doc(authorityPath).update({ netSpendLimitMicroUsd: amount });
    const second = request();
    const outcomes = await Promise.allSettled([coordinator.prepare(owner, input, policy, limits, amount), coordinator.prepare(owner, second, policy, limits, amount)]);
    expect(outcomes.filter((o) => o.status === "fulfilled")).toHaveLength(1);
    expect((await db.doc(monthPath).get()).data()?.heldMicroUsd).toBe(amount);
    expect((await db.doc(`executionOwners/${owner}`).get()).data()?.active).toBe(1);
  });
  it("claims job and money exactly once and cannot reclaim a persisted dispatch", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    now++;
    const claims = await Promise.all(Array.from({ length: 6 }, () => coordinator.claim(owner, input.requestId)));
    expect(claims.filter(Boolean)).toHaveLength(1);
    const current = await state(input);
    expect(current.job?.state).toBe("DISPATCHING"); expect(current.money?.state).toBe("DISPATCHING");
    expect(current.job?.changedAtMs).toBe(current.money?.changedAtMs);
    expect(current.quota?.active).toBe(1); expect(current.month?.heldMicroUsd).toBe(amount);
    expect(await new ExecutionCoordinator(db, () => now).claim(owner, input.requestId)).toBe(false);
    await expect(coordinator.cancelPrepared(owner, input.requestId)).rejects.toThrow("UNKNOWN_BUDGET_MUST_RECONCILE");
  });
  it("claim/cancel race has one coherent outcome and never releases claimed money", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    now++;
    await Promise.allSettled([coordinator.claim(owner, input.requestId), coordinator.cancelPrepared(owner, input.requestId)]);
    const current = await state(input);
    if (current.job?.state === "CANCELLED") {
      expect(current.money?.state).toBe("CANCELLED"); expect(current.quota?.active).toBe(0); expect(current.month?.heldMicroUsd).toBe(0);
      expect(await coordinator.claim(owner, input.requestId)).toBe(false);
    } else {
      expect(current.job?.state).toBe("DISPATCHING"); expect(current.money?.state).toBe("DISPATCHING");
      expect(current.quota?.active).toBe(1); expect(current.month?.heldMicroUsd).toBe(amount);
    }
    expect(current.day?.count).toBe(1);
  });
  it("concurrent pre-claim cancellation releases active capacity/money once, retaining daily attempts and payload", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    now++;
    await Promise.all(Array.from({ length: 6 }, () => coordinator.cancelPrepared(owner, input.requestId)));
    const current = await state(input);
    expect(current.job?.state).toBe("CANCELLED"); expect(current.money?.state).toBe("CANCELLED");
    expect(current.quota?.active).toBe(0); expect(current.month?.heldMicroUsd).toBe(0); expect(current.month?.spentMicroUsd).toBe(0);
    expect(current.day?.count).toBe(1); expect(current.payload?.source).toBe(input.source);
    expect((await coordinator.prepare(owner, input, policy, limits, amount)).state).toBe("CANCELLED");
  });
  it("takes fresh time after admission reads, not an earlier callback snapshot", async () => {
    const input = request();
    let reads = 0;
    const delayed = new ExecutionCoordinator(db, () => ++reads === 1 ? now : authority.expiresAtMs);
    await expect(delayed.prepare(owner, input, policy, limits, amount)).rejects.toThrow("BUDGET_AUTHORITY_UNAVAILABLE");
    expect((await state(input)).job).toBeUndefined();
  });
  it("rechecks authority on a simulated callback retry and discards the first callback's writes", async () => {
    const input = request();
    // Simulate Firestore discarding callback1's writes before invoking callback2.
    // This proves callback freshness, not the SDK's actual conflict-retry implementation.
    const retryDb = {
      doc: db.doc.bind(db),
      runTransaction: <T>(work: (tx: Transaction) => Promise<T>) => db.runTransaction(async (tx) => {
        const discarded: Transaction = {
          get: tx.get.bind(tx),
          create: (): Transaction => discarded,
          set: (): Transaction => discarded,
        } as unknown as Transaction;
        await work(discarded);
        now = authority.expiresAtMs;
        return work(tx);
      }),
    } as unknown as Firestore;
    await expect(new ExecutionCoordinator(retryDb, () => now).prepare(owner, input, policy, limits, amount)).rejects.toThrow("BUDGET_AUTHORITY_UNAVAILABLE");
    const current = await state(input);
    expect(current.job).toBeUndefined(); expect(current.money).toBeUndefined(); expect(current.payload).toBeUndefined();
    expect(current.quota).toBeUndefined(); expect(current.month?.heldMicroUsd).toBe(0);
  });
  it("rejects a day rollover between reads and commit without selecting a stale day or month", async () => {
    const input = request();
    let calls = 0;
    const midnight = Date.UTC(2026, 9, 13, 23, 59, 59, 999);
    const delayed = new ExecutionCoordinator(db, () => midnight + (++calls === 1 ? 0 : 1));
    await expect(delayed.prepare(owner, input, policy, limits, amount)).rejects.toThrow("ADMISSION_CLOCK_ROLLOVER");
    expect((await state(input)).job).toBeUndefined();
  });
  it("fresh claim authority blocks kill, expiry and reduced caps without half-claim", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    for (const patch of [{ enabled: false }, { expiresAtMs: now }, { netSpendLimitMicroUsd: amount - 1 }]) {
      await db.doc(authorityPath).set({ ...authority, ...patch });
      await expect(coordinator.claim(owner, input.requestId)).rejects.toThrow();
      const current = await state(input);
      expect(current.job?.state).toBe("PREPARED"); expect(current.money?.state).toBe("RESERVED");
      expect(current.quota?.active).toBe(1); expect(current.month?.heldMicroUsd).toBe(amount);
    }
  });
  it("a simulated claim callback retry takes fresh time and cannot commit stale permission", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    const retryDb = {
      doc: db.doc.bind(db),
      runTransaction: <T>(work: (tx: Transaction) => Promise<T>) => db.runTransaction(async (tx) => {
        const discarded: Transaction = {
          get: tx.get.bind(tx), create: (): Transaction => discarded, set: (): Transaction => discarded,
        } as unknown as Transaction;
        await work(discarded);
        now = authority.expiresAtMs;
        return work(tx);
      }),
    } as unknown as Firestore;
    await expect(new ExecutionCoordinator(retryDb, () => now).claim(owner, input.requestId)).rejects.toThrow("BUDGET_AUTHORITY_UNAVAILABLE");
    const current = await state(input);
    expect(current.job?.state).toBe("PREPARED"); expect(current.money?.state).toBe("RESERVED");
    expect(current.quota?.active).toBe(1); expect(current.month?.heldMicroUsd).toBe(amount);
  });
  it("preserves original month/time on replay and permits only old-month prepared cancellation after rollover", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    const original = await state(input);
    now = Date.UTC(2026, 10, 1);
    expect((await coordinator.prepare(owner, input, policy, limits, amount)).createdAtMs).toBe(original.job?.createdAtMs);
    await expect(coordinator.claim(owner, input.requestId)).rejects.toThrow();
    await coordinator.cancelPrepared(owner, input.requestId);
    expect((await state(input)).month?.heldMicroUsd).toBe(0);
    expect((await db.doc("executionBudgetMonths/2026-11").get()).exists).toBe(false);
  });
  it("rejects orphaned or corrupt payload/job/money/quota without releasing or overwriting", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    const r = refs(input), original = await state(input);
    await r.payload.update({ source: "tampered" });
    await expect(coordinator.claim(owner, input.requestId)).rejects.toThrow("PAYLOAD_BINDING_MISMATCH");
    await r.payload.set(original.payload!);
    await r.job.update({ ownerUid: "other" });
    await expect(coordinator.cancelPrepared(owner, input.requestId)).rejects.toThrow("OWNER_MISMATCH");
    await r.job.set(original.job!);
    await r.money.update({ amountMicroUsd: amount + 1 });
    await expect(coordinator.claim(owner, input.requestId)).rejects.toThrow();
    await r.money.set(original.money!);
    await r.quota.update({ active: "1" });
    await expect(coordinator.cancelPrepared(owner, input.requestId)).rejects.toThrow("INVALID_QUOTA");
    await r.quota.set(original.quota!);
    await r.money.delete();
    await expect(coordinator.prepare(owner, input, policy, limits, amount)).rejects.toThrow("INCOMPLETE_PREPARATION");
    expect((await state(input)).job).toEqual(original.job); expect((await state(input)).month).toEqual(original.month);
  });
  it("never addresses another owner's records and rejects absent/oversized/forged requests before mutation", async () => {
    const input = request();
    await expect(coordinator.prepare(owner, { ...input, verdict: "ACCEPTED" }, policy, limits, amount)).rejects.toThrow();
    await expect(coordinator.prepare(owner, { ...input, source: "é".repeat(50_001) }, policy, limits, amount)).rejects.toThrow();
    expect((await state(input)).job).toBeUndefined();
    await coordinator.prepare(owner, input, policy, limits, amount);
    await expect(coordinator.claim("other-owner", input.requestId)).rejects.toThrow("NOT_FOUND");
    await expect(coordinator.cancelPrepared("../owner", input.requestId)).rejects.toThrow();
    expect((await state(input)).job?.state).toBe("PREPARED");
  });
  it("blocks every standalone mutator/input/adoption path for coordinator-owned records without partial writes", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    const original = await state(input), job = storedExecutionJob(original.job, owner, input.requestId);
    const legacy = new ExecutionLedger(db), money = new ExecutionMoneyLedger(db, () => now);
    const dispatchId = budgetDispatchId(job), unmarked = executionIdentity(owner, input, policy, job.createdAtMs);
    const evaluation = { ownerUid: owner, requestId: input.requestId, binding: job.binding, verdict: "ACCEPTED" as const };
    const attempts = [
      () => legacy.reserve(job, limits), () => legacy.reserve(unmarked, limits),
      () => legacy.claim(owner, input.requestId, now),
      () => legacy.transition(owner, input.requestId, "CANCELLED", now),
      () => legacy.evaluate(owner, input.requestId, evaluation, now),
      () => money.reserve(job, amount), () => money.reserve(unmarked, amount),
      () => money.claim(dispatchId), () => money.markUnknown(dispatchId),
      () => money.recordReceipt(dispatchId, "sb-12345678"),
      () => money.settle(dispatchId, { kind: "NOT_CREATED_FINAL" as const, evidenceHash: "c".repeat(64), finalCostMicroUsd: 0 }),
      () => money.cancelReserved(dispatchId),
    ];
    for (const attempt of attempts) {
      await expect(attempt()).rejects.toThrow("COORDINATOR_OWNED_OPERATION");
      expect(await state(input)).toEqual(original);
    }
    const status = await legacy.status(owner, input.requestId);
    expect(status.state).toBe("PREPARED"); expect(status).not.toHaveProperty("coordinationOwner");
    expect(original.job?.coordinationOwner).toBe(ATOMIC_COORDINATION_OWNER);
    expect(original.money?.coordinationOwner).toBe(ATOMIC_COORDINATION_OWNER);
  });
  it("guards legacy state-return shortcuts after joint claim/cancellation", async () => {
    const first = request(), second = request();
    await coordinator.prepare(owner, first, policy, limits, amount);
    await coordinator.prepare(owner, second, policy, limits, amount);
    await coordinator.claim(owner, first.requestId);
    await coordinator.cancelPrepared(owner, second.requestId);
    const legacy = new ExecutionLedger(db), money = new ExecutionMoneyLedger(db, () => now);
    for (const input of [first, second]) {
      const original = await state(input), dispatchId = budgetDispatchId({ ownerUid: owner, requestId: input.requestId });
      await expect(legacy.claim(owner, input.requestId, now)).rejects.toThrow("COORDINATOR_OWNED_OPERATION");
      await expect(money.claim(dispatchId)).rejects.toThrow("COORDINATOR_OWNED_OPERATION");
      await expect(money.cancelReserved(dispatchId)).rejects.toThrow("COORDINATOR_OWNED_OPERATION");
      expect(await state(input)).toEqual(original);
    }
  });
  it("rejects unmarked/partial/unknown ownership instead of adopting old or stripped records", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    const r = refs(input), original = await state(input);
    const unmarkedJob = { ...original.job! }; delete unmarkedJob.coordinationOwner;
    await r.job.set(unmarkedJob);
    await expect(coordinator.claim(owner, input.requestId)).rejects.toThrow("COORDINATOR_OWNERSHIP_MISMATCH");
    await r.job.set(original.job!);
    const strippedMoney = { ...moneyReservationSchema.parse(original.money) };
    delete strippedMoney.coordinationOwner;
    await r.money.set(strippedMoney);
    await expect(coordinator.cancelPrepared(owner, input.requestId)).rejects.toThrow();
    // Even an internally valid unmarked legacy fingerprint cannot be adopted.
    strippedMoney.fingerprint = reservationFingerprint(strippedMoney);
    await r.money.set(strippedMoney); await r.job.set(unmarkedJob);
    await expect(coordinator.prepare(owner, input, policy, limits, amount)).rejects.toThrow("COORDINATOR_OWNERSHIP_MISMATCH");
    await r.job.set({ ...original.job!, coordinationOwner: "other" });
    await expect(coordinator.claim(owner, input.requestId)).rejects.toThrow();
    await r.job.set(original.job!); await r.money.set({ ...original.money!, coordinationOwner: "other" });
    await expect(coordinator.cancelPrepared(owner, input.requestId)).rejects.toThrow();
    expect((await state(input)).quota).toEqual(original.quota);
    expect((await state(input)).month).toEqual(original.month);
  });
  it("races joint claim/cancel against legacy attempts without allowing a mixed path", async () => {
    const input = request();
    await coordinator.prepare(owner, input, policy, limits, amount);
    const legacy = new ExecutionLedger(db), money = new ExecutionMoneyLedger(db, () => now);
    const dispatchId = budgetDispatchId({ ownerUid: owner, requestId: input.requestId });
    const outcomes = await Promise.allSettled([
      coordinator.claim(owner, input.requestId), coordinator.cancelPrepared(owner, input.requestId),
      legacy.claim(owner, input.requestId, now), legacy.transition(owner, input.requestId, "CANCELLED", now),
      money.claim(dispatchId), money.cancelReserved(dispatchId),
    ]);
    for (const outcome of outcomes.slice(2)) {
      expect(outcome.status).toBe("rejected");
      if (outcome.status === "rejected") expect(String(outcome.reason)).toContain("COORDINATOR_OWNED_OPERATION");
    }
    const current = await state(input);
    if (current.job?.state === "CANCELLED") {
      expect(current.money?.state).toBe("CANCELLED"); expect(current.quota?.active).toBe(0); expect(current.month?.heldMicroUsd).toBe(0);
    } else {
      expect(current.job?.state).toBe("DISPATCHING"); expect(current.money?.state).toBe("DISPATCHING");
      expect(current.quota?.active).toBe(1); expect(current.month?.heldMicroUsd).toBe(amount);
    }
    expect(current.day?.count).toBe(1);
  });
  it("preserves valid standalone legacy reserve/claim/record/evaluate/settle/cancel and sanitized status", async () => {
    // Synthetic internal evaluations below prove legacy ledger compatibility, not real execution.
    const input = request(), legacy = new ExecutionLedger(db), money = new ExecutionMoneyLedger(db, () => now);
    const job = executionIdentity(owner, input, policy, now), dispatchId = budgetDispatchId(job);
    track(`users/${owner}/submissions/${input.requestId}`);
    track(`users/${owner}/verifiedProgress/${job.binding.problemRevision}`);
    await legacy.reserve(job, limits);
    const reserved = await money.reserve(job, amount);
    expect(reserved).not.toHaveProperty("coordinationOwner");
    expect(reserved.fingerprint).toBe(reservationFingerprint({ payloadHash: job.payloadHash, binding: job.binding,
      month: reserved.month, createdAtMs: job.createdAtMs, amountMicroUsd: amount }));
    expect(await legacy.claim(owner, input.requestId, now)).toBe(true);
    expect(await money.claim(dispatchId)).toBe(true);
    await legacy.transition(owner, input.requestId, "UNKNOWN", now); await money.markUnknown(dispatchId);
    await money.recordReceipt(dispatchId, "sb-12345678"); await money.recordReceipt(dispatchId, "sb-12345678");
    await legacy.transition(owner, input.requestId, "RUNNING", now);
    const evaluation = { ownerUid: owner, requestId: input.requestId, binding: job.binding, verdict: "ACCEPTED" as const };
    await legacy.evaluate(owner, input.requestId, evaluation, now); await legacy.evaluate(owner, input.requestId, evaluation, now);
    const proof = { kind: "CREATED_FINAL" as const, evidenceHash: "c".repeat(64), finalCostMicroUsd: 5, providerId: "sb-12345678" };
    await money.settle(dispatchId, proof); await money.settle(dispatchId, proof);
    expect((await legacy.status(owner, input.requestId)).state).toBe("EVALUATED");
    expect(await legacy.status(owner, input.requestId)).not.toHaveProperty("coordinationOwner");
    expect((await legacy.reserve(job, limits)).state).toBe("EVALUATED");
    expect((await money.reserve(job, amount)).state).toBe("SETTLED");
    const cancelledInput = request(), cancelledJob = executionIdentity(owner, cancelledInput, policy, now);
    await legacy.reserve(cancelledJob, limits); await money.reserve(cancelledJob, amount);
    await legacy.transition(owner, cancelledInput.requestId, "CANCELLED", now);
    await money.cancelReserved(budgetDispatchId(cancelledJob)); await money.cancelReserved(budgetDispatchId(cancelledJob));
    const failedInput = request(), failedJob = executionIdentity(owner, failedInput, policy, now);
    await legacy.reserve(failedJob, limits); await money.reserve(failedJob, amount);
    await legacy.claim(owner, failedInput.requestId, now); await money.claim(budgetDispatchId(failedJob));
    await legacy.transition(owner, failedInput.requestId, "FAILED_INFRA", now);
    await money.markUnknown(budgetDispatchId(failedJob));
    await money.settle(budgetDispatchId(failedJob), { kind: "NOT_CREATED_FINAL", evidenceHash: "d".repeat(64), finalCostMicroUsd: 0 });
    expect((await db.doc(`executionOwners/${owner}`).get()).data()?.active).toBe(0);
    expect((await db.doc(monthPath).get()).data()?.heldMicroUsd).toBe(0);
    expect((await db.doc(monthPath).get()).data()?.spentMicroUsd).toBe(5);
  });
});
