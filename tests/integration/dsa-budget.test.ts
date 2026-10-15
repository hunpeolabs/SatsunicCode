import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { deleteApp, initializeApp, type App } from "firebase-admin/app";
import {
  getFirestore,
  type Firestore,
  type DocumentReference,
  type Transaction,
} from "firebase-admin/firestore";
import {
  ExecutionMoneyLedger,
  budgetDispatchId,
  type BudgetAuthority,
} from "../../functions/src/execution/budget";
import { executionIdentity } from "../../functions/src/execution/ledger";
import type { ExecutionJob } from "../../packages/domain/src/execution-job";

if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
  throw Error("Explicit local demo Firestore emulator required");
let app: App,
  db: Firestore,
  ledger: ExecutionMoneyLedger,
  refs: DocumentReference[];
let now: number, authority: BudgetAuthority;
const policy = {
  problemRevision: "duplicate-check-v1" as const,
  language: "python" as const,
  testRevision: "tests-v1",
  runtimeRevision: "python-v1",
};
function track(path: string) {
  const ref = db.doc(path);
  refs.push(ref);
  return ref;
}
function job(ownerUid = `money-${crypto.randomUUID()}`) {
  const j = executionIdentity(
    ownerUid,
    {
      requestId: crypto.randomUUID(),
      source: "not executed",
      mode: "submit",
      problemRevision: policy.problemRevision,
      language: policy.language,
    },
    policy,
    now,
  );
  track(`executionBudgetDispatches/${budgetDispatchId(j)}`);
  return j;
}
const authorityPath = "executionBudgetAuthority/runner-main";
const monthPath = "executionBudgetMonths/2026-10";
beforeEach(async () => {
  now = Date.UTC(2026, 9, 12, 12);
  const projectId = `demo-dsa-money-${crypto.randomUUID().slice(0, 8)}`;
  if (!projectId.startsWith("demo-")) throw Error("Demo project required");
  app = initializeApp({ projectId }, projectId);
  db = getFirestore(app);
  refs = [];
  ledger = new ExecutionMoneyLedger(db, () => now);
  authority = {
    workspace: "hunpeo97",
    environment: "main",
    enabled: true,
    revision: "a".repeat(64),
    billingMonth: "2026-10",
    verifiedAtMs: now - 1000,
    expiresAtMs: now + 10000,
    totalUsageLimitMicroUsd: 42_000_000,
    netSpendLimitMicroUsd: 12_000_000,
    ledgerLimitMicroUsd: 42_000_000,
    untrackedUsageMicroUsd: 0,
  };
  const batch = db.batch();
  batch.set(track(authorityPath), authority);
  batch.set(track(monthPath), {
    month: "2026-10",
    heldMicroUsd: 0,
    spentMicroUsd: 0,
    revision: 0,
    initializationEvidenceHash: "b".repeat(64),
  });
  await batch.commit();
});
afterEach(async () => {
  // Only this test's named demo project and explicitly allocated synthetic refs.
  const batch = db.batch();
  for (const ref of refs) batch.delete(ref);
  await batch.commit();
  await db.terminate();
  await deleteApp(app);
});
describe("Transactional monthly money ledger; demo only, no provider or student execution", () => {
  function clockDelayedDb(advance: () => void, retry: boolean) {
    function wrap(tx: Transaction, discardWrites: boolean): Transaction {
      return new Proxy(tx, {
        get(target, key) {
          if (
            discardWrites &&
            ["create", "set", "update", "delete"].includes(String(key))
          )
            return () => target;
          if (key === "get")
            return async (ref: DocumentReference) => {
              const snapshot = await target.get(ref);
              if (!retry) advance();
              return snapshot;
            };
          const value = Reflect.get(target, key);
          return typeof value === "function" ? value.bind(target) : value;
        },
      });
    }
    return {
      doc: db.doc.bind(db),
      runTransaction: async <T>(update: (tx: Transaction) => Promise<T>) => {
        // Simulate Firestore invoking the same callback again without committing the first attempt.
        if (retry) {
          await db.runTransaction((tx) => update(wrap(tx, true)));
          advance();
        }
        return db.runTransaction((tx) => update(wrap(tx, false)));
      },
    } as unknown as Firestore;
  }
  for (const retry of [false, true])
    it(`rechecks trusted time after reads${retry ? " and transaction callback retry" : ""}`, async () => {
      const before = now,
        j = job();
      const delayed = new ExecutionMoneyLedger(
        clockDelayedDb(() => {
          now = authority.expiresAtMs;
        }, retry),
        () => now,
      );
      await expect(delayed.reserve(j, 100)).rejects.toThrow(
        "BUDGET_AUTHORITY_UNAVAILABLE",
      );
      expect((await db.doc(monthPath).get()).data()?.heldMicroUsd).toBe(0);
      now = before;
      const r = await ledger.reserve(j, 100);
      await expect(delayed.claim(r.dispatchId)).rejects.toThrow(
        "BUDGET_AUTHORITY_UNAVAILABLE",
      );
      expect(
        (await db.doc(`executionBudgetDispatches/${r.dispatchId}`).get()).data()
          ?.state,
      ).toBe("RESERVED");
    });
  it("corrupt state, receipt, time or immutable binding never permits dispatch or duplicate reserve", async () => {
    const j = job(),
      r = await ledger.reserve(j, 100),
      ref = db.doc(`executionBudgetDispatches/${r.dispatchId}`);
    for (const patch of [
      { providerId: "sb-synthetic-receipt" },
      { finalCostMicroUsd: 0 },
      { changedAtMs: r.createdAtMs - 1 },
      { month: "2026-09" },
      { ownerUid: "other" },
      { requestId: crypto.randomUUID() },
      { binding: { ...r.binding, sourceHash: "c".repeat(64) } },
      { state: "RECEIPTED" },
      {
        state: "SETTLED",
        finalCostMicroUsd: 1,
        settlementEvidenceHash: "d".repeat(64),
      },
    ]) {
      await ref.set({ ...r, ...patch });
      await expect(ledger.claim(r.dispatchId)).rejects.toThrow();
      await expect(ledger.reserve(j, 100)).rejects.toThrow();
    }
    await ref.set(r);
    expect((await db.doc(monthPath).get()).data()?.heldMicroUsd).toBe(100);
  });
  it("concurrent duplicate reservations hold once and changed money/source is rejected", async () => {
    const j = job();
    const r = await Promise.all(
      Array.from({ length: 8 }, () => ledger.reserve(j, 100)),
    );
    expect(new Set(r.map((x) => x.dispatchId)).size).toBe(1);
    expect((await db.doc(monthPath).get()).data()?.heldMicroUsd).toBe(100);
    await expect(ledger.reserve(j, 101)).rejects.toThrow(
      "BUDGET_REQUEST_CONFLICT",
    );
    await expect(
      ledger.reserve({ ...j, payloadHash: "c".repeat(64) }, 100),
    ).rejects.toThrow("BUDGET_REQUEST_CONFLICT");
  });
  it("concurrent distinct admissions cannot overspend monthly money", async () => {
    const jobs = [job(), job(), job()];
    const r = await Promise.allSettled(
      jobs.map((j) => ledger.reserve(j, 8_000_000)),
    );
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect((await db.doc(monthPath).get()).data()?.heldMicroUsd).toBe(
      8_000_000,
    );
  });
  it("one dispatcher wins, UNKNOWN retains money and forbids redispatch/cancellation", async () => {
    const r = await ledger.reserve(job(), 100);
    const wins = await Promise.all(
      Array.from({ length: 8 }, () => ledger.claim(r.dispatchId)),
    );
    expect(wins.filter(Boolean)).toHaveLength(1);
    await ledger.markUnknown(r.dispatchId);
    expect(await ledger.claim(r.dispatchId)).toBe(false);
    await expect(ledger.cancelReserved(r.dispatchId)).rejects.toThrow(
      "UNKNOWN_BUDGET_MUST_RECONCILE",
    );
    await expect(
      ledger.settle(r.dispatchId, {
        kind: "CREATED_FINAL",
        evidenceHash: "d".repeat(64),
        finalCostMicroUsd: 1,
        providerId: "sb-synthetic-receipt",
      }),
    ).rejects.toThrow("SETTLEMENT_OUTCOME_MISMATCH");
    expect((await db.doc(monthPath).get()).data()?.heldMicroUsd).toBe(100);
  });
  it("kill switch, expiry and lowered cap are rechecked immediately at claim", async () => {
    const r = await ledger.reserve(job(), 100);
    await db.doc(authorityPath).update({ enabled: false });
    await expect(ledger.claim(r.dispatchId)).rejects.toThrow(
      "BUDGET_AUTHORITY_UNAVAILABLE",
    );
    await db.doc(authorityPath).set({ ...authority, expiresAtMs: now });
    await expect(ledger.claim(r.dispatchId)).rejects.toThrow(
      "BUDGET_AUTHORITY_UNAVAILABLE",
    );
    await db.doc(authorityPath).set({ ...authority, ledgerLimitMicroUsd: 99 });
    await expect(ledger.claim(r.dispatchId)).rejects.toThrow(
      "BUDGET_AUTHORITY_UNAVAILABLE",
    );
    expect(
      (await db.doc(`executionBudgetDispatches/${r.dispatchId}`).get()).data()
        ?.state,
    ).toBe("RESERVED");
  });
  it("receipt binding and final settlement are idempotent; conflicting proof/cost is rejected", async () => {
    const r = await ledger.reserve(job(), 100);
    await ledger.claim(r.dispatchId);
    await ledger.markUnknown(r.dispatchId);
    await ledger.recordReceipt(r.dispatchId, "sb-synthetic-receipt");
    await expect(
      ledger.recordReceipt(r.dispatchId, "sb-different-receipt"),
    ).rejects.toThrow("CONFLICTING_PROVIDER_RECEIPT");
    const final = {
      kind: "CREATED_FINAL" as const,
      providerId: "sb-synthetic-receipt",
      evidenceHash: "d".repeat(64),
      finalCostMicroUsd: 7,
    };
    await Promise.all(
      Array.from({ length: 6 }, () => ledger.settle(r.dispatchId, final)),
    );
    expect((await db.doc(monthPath).get()).data()).toMatchObject({
      heldMicroUsd: 0,
      spentMicroUsd: 7,
    });
    await expect(
      ledger.settle(r.dispatchId, { ...final, finalCostMicroUsd: 8 }),
    ).rejects.toThrow("CONFLICTING_SETTLEMENT");
    await expect(
      ledger.settle(r.dispatchId, { ...final, evidenceHash: "e".repeat(64) }),
    ).rejects.toThrow("CONFLICTING_SETTLEMENT");
    expect(await ledger.claim(r.dispatchId)).toBe(false);
  });
  it("synthetic final NOT_CREATED proof closes UNKNOWN once, never a running-only NOT_FOUND", async () => {
    const r = await ledger.reserve(job(), 100);
    await ledger.claim(r.dispatchId);
    await ledger.markUnknown(r.dispatchId);
    // Internal trusted call with a synthetic proof hash; this is not a real provider reconciliation.
    const proof = {
      kind: "NOT_CREATED_FINAL" as const,
      evidenceHash: "f".repeat(64),
      finalCostMicroUsd: 2,
    };
    await Promise.all([
      ledger.settle(r.dispatchId, proof),
      ledger.settle(r.dispatchId, proof),
    ]);
    expect((await db.doc(monthPath).get()).data()).toMatchObject({
      heldMicroUsd: 0,
      spentMicroUsd: 2,
    });
    expect(await ledger.claim(r.dispatchId)).toBe(false);
  });
  it("pre-dispatch cancellation releases exactly once and final overrun remains visible", async () => {
    const cancelled = await ledger.reserve(job(), 100);
    await Promise.all(
      Array.from({ length: 4 }, () =>
        ledger.cancelReserved(cancelled.dispatchId),
      ),
    );
    expect(await ledger.claim(cancelled.dispatchId)).toBe(false);
    const r = await ledger.reserve(job(), 100);
    await ledger.claim(r.dispatchId);
    await ledger.recordReceipt(r.dispatchId, "sb-synthetic-receipt");
    await ledger.settle(r.dispatchId, {
      kind: "CREATED_FINAL",
      providerId: "sb-synthetic-receipt",
      evidenceHash: "d".repeat(64),
      finalCostMicroUsd: 50_000_000,
    });
    expect((await db.doc(monthPath).get()).data()).toMatchObject({
      heldMicroUsd: 0,
      spentMicroUsd: 50_000_000,
    });
    await expect(ledger.reserve(job(), 1)).rejects.toThrow(
      "MONTHLY_BUDGET_EXCEEDED",
    );
  });
  it("missing/corrupt month never assumes zero; old identities cannot create a second-month hold", async () => {
    const j = job();
    await db.doc(monthPath).delete();
    await expect(ledger.reserve(j, 100)).rejects.toThrow(
      "BUDGET_NOT_INITIALIZED",
    );
    await db.doc(monthPath).set({
      month: "2026-10",
      heldMicroUsd: -1,
      spentMicroUsd: 0,
      revision: 0,
      initializationEvidenceHash: "b".repeat(64),
    });
    await expect(ledger.reserve(j, 100)).rejects.toThrow();
    await db.doc(monthPath).update({ heldMicroUsd: 0 });
    await ledger.reserve(j, 100);
    now = Date.UTC(2026, 10, 1);
    await db.doc(authorityPath).set({
      ...authority,
      billingMonth: "2026-11",
      verifiedAtMs: now - 1000,
      expiresAtMs: now + 1000,
    });
    await track("executionBudgetMonths/2026-11").set({
      month: "2026-11",
      heldMicroUsd: 0,
      spentMicroUsd: 0,
      revision: 0,
      initializationEvidenceHash: "b".repeat(64),
    });
    await expect(ledger.reserve(j, 100)).rejects.toThrow("WRONG_BUDGET_MONTH");
    const changed: ExecutionJob = { ...j, createdAtMs: now, changedAtMs: now };
    await expect(ledger.reserve(changed, 100)).rejects.toThrow(
      "BUDGET_REQUEST_CONFLICT",
    );
    expect(
      (await db.doc("executionBudgetMonths/2026-11").get()).data()
        ?.heldMicroUsd,
    ).toBe(0);
  });
});
