import { describe, expect, it } from "vitest";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import {
  executionIdentity,
  ExecutionLedger,
} from "../../functions/src/execution/ledger";
if (process.env.FIRESTORE_EMULATOR_HOST !== "127.0.0.1:8080")
  throw Error("Explicit demo Firestore emulator required");
const db = getFirestore(
  initializeApp(
    { projectId: "demo-satsuniccode" },
    `dsa-hardening-${Date.now()}`,
  ),
);
const ledger = new ExecutionLedger(db);
const policy = {
  problemRevision: "duplicate-check-v1" as const,
  language: "python" as const,
  testRevision: "tests-v1",
  runtimeRevision: "python-v1",
};
function job(owner = `dsa-${crypto.randomUUID()}`, mode = "submit") {
  return executionIdentity(
    owner,
    {
      problemRevision: policy.problemRevision,
      language: policy.language,
      source: "not-executed",
      mode,
      requestId: crypto.randomUUID(),
    },
    policy,
    Date.now(),
  );
}
describe("DSA transactional ledger on local demo emulator; no runner", () => {
  it("concurrent retries reserve once, reject altered payload and allow only one dispatcher", async () => {
    const a = job(),
      limits = { concurrent: 2, daily: 2 };
    const reserved = await Promise.all(
      Array.from({ length: 6 }, () => ledger.reserve(a, limits)),
    );
    expect(reserved.every((r) => r.payloadHash === a.payloadHash)).toBe(true);
    expect(
      (await db.doc(`executionOwners/${a.ownerUid}`).get()).data()?.active,
    ).toBe(1);
    await expect(
      ledger.reserve({ ...a, payloadHash: "0".repeat(64) }, limits),
    ).rejects.toThrow("REQUEST_CONFLICT");
    const claims = await Promise.all(
      Array.from({ length: 6 }, () =>
        ledger.claim(a.ownerUid, a.requestId, Date.now()),
      ),
    );
    expect(claims.filter(Boolean)).toHaveLength(1);
    await ledger.transition(a.ownerUid, a.requestId, "UNKNOWN", Date.now());
    expect(await ledger.claim(a.ownerUid, a.requestId, Date.now())).toBe(false);
    const status = await ledger.status(a.ownerUid, a.requestId);
    expect(status.state).toBe("UNKNOWN");
    expect(status).not.toHaveProperty("binding");
    await expect(
      ledger.status(`other-${a.ownerUid}`, a.requestId),
    ).rejects.toThrow("NOT_FOUND");
  });
  it("concurrent quota admission is bounded and terminal release occurs once", async () => {
    const a = job(),
      b = job(a.ownerUid),
      limits = { concurrent: 1, daily: 2 };
    const results = await Promise.allSettled([
      ledger.reserve(a, limits),
      ledger.reserve(b, limits),
    ]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    const winner = results[0]?.status === "fulfilled" ? a : b;
    await Promise.all(
      Array.from({ length: 4 }, () =>
        ledger.transition(
          winner.ownerUid,
          winner.requestId,
          "CANCELLED",
          Date.now(),
        ),
      ),
    );
    expect(
      (await db.doc(`executionOwners/${a.ownerUid}`).get()).data()?.active,
    ).toBe(0);
    await ledger.reserve(job(a.ownerUid), limits);
    await expect(ledger.reserve(job(a.ownerUid), limits)).rejects.toThrow(
      "QUOTA_EXCEEDED",
    );
  });
  it("trusted Accepted projects exactly once, and repeated distinct accepts preserve first solve", async () => {
    const a = job(),
      limits = { concurrent: 2, daily: 3 };
    await ledger.reserve(a, limits);
    await ledger.claim(a.ownerUid, a.requestId, Date.now());
    const result = {
      ownerUid: a.ownerUid,
      requestId: a.requestId,
      binding: a.binding,
      verdict: "ACCEPTED" as const,
    };
    await Promise.all(
      Array.from({ length: 4 }, () =>
        ledger.evaluate(a.ownerUid, a.requestId, result, Date.now()),
      ),
    );
    const solved = db.doc(
      `users/${a.ownerUid}/verifiedProgress/${a.binding.problemRevision}`,
    );
    expect((await solved.get()).data()?.firstAcceptedRequestId).toBe(
      a.requestId,
    );
    expect(
      (await db.collection(`users/${a.ownerUid}/submissions`).get()).size,
    ).toBe(1);
    const b = job(a.ownerUid);
    await ledger.reserve(b, limits);
    await ledger.claim(b.ownerUid, b.requestId, Date.now());
    await ledger.evaluate(
      b.ownerUid,
      b.requestId,
      {
        ownerUid: b.ownerUid,
        requestId: b.requestId,
        binding: b.binding,
        verdict: "ACCEPTED",
      },
      Date.now(),
    );
    expect((await solved.get()).data()?.firstAcceptedRequestId).toBe(
      a.requestId,
    );
    expect(
      (await db.doc(`executionOwners/${a.ownerUid}`).get()).data()?.active,
    ).toBe(0);
    await expect(
      ledger.evaluate(
        a.ownerUid,
        a.requestId,
        {
          ownerUid: a.ownerUid,
          requestId: a.requestId,
          binding: { ...a.binding, runtimeRevision: "changed" },
          verdict: "ACCEPTED",
        },
        Date.now(),
      ),
    ).rejects.toThrow("STALE_EVALUATION");
  });
  it("Run Accepted and infra failures never project submission/verified solve", async () => {
    const a = job(undefined, "run"),
      b = job(a.ownerUid);
    await ledger.reserve(a, { concurrent: 2, daily: 2 });
    await ledger.claim(a.ownerUid, a.requestId, Date.now());
    await ledger.evaluate(
      a.ownerUid,
      a.requestId,
      {
        ownerUid: a.ownerUid,
        requestId: a.requestId,
        binding: a.binding,
        verdict: "ACCEPTED",
      },
      Date.now(),
    );
    await ledger.reserve(b, { concurrent: 2, daily: 2 });
    await ledger.claim(b.ownerUid, b.requestId, Date.now());
    await ledger.transition(
      b.ownerUid,
      b.requestId,
      "FAILED_INFRA",
      Date.now(),
    );
    expect(
      (await db.collection(`users/${a.ownerUid}/submissions`).get()).empty,
    ).toBe(true);
    expect(
      (await db.collection(`users/${a.ownerUid}/verifiedProgress`).get()).empty,
    ).toBe(true);
  });
});

it("corrupt quota and bypassed dispatch operation fail closed without projection", async () => {
  const a = job();
  await ledger.reserve(a, { concurrent: 1, daily: 2 });
  await db.doc(`executionOwners/${a.ownerUid}`).update({ active: "1" });
  await expect(
    ledger.transition(a.ownerUid, a.requestId, "CANCELLED", Date.now()),
  ).rejects.toThrow("INVALID_QUOTA");
  expect((await ledger.status(a.ownerUid, a.requestId)).state).toBe("PREPARED");
  await expect(
    ledger.transition(
      a.ownerUid,
      a.requestId,
      "DISPATCHING" as never,
      Date.now(),
    ),
  ).rejects.toThrow("INVALID_OPERATION");
});
