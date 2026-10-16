/* Local-only recovery regression. Does not clear the database. */
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:18427";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:19427";
process.env.GCLOUD_PROJECT = "demo-feedcode-growth";
process.env.FUNCTIONS_EMULATOR = "true";
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const fs = require("node:fs");
require("firebase-admin/app").initializeApp({
  projectId: "demo-feedcode-growth",
});
const { getFirestore, Timestamp } = require("firebase-admin/firestore");
const db = getFirestore();
const {
  digest,
} = require("/private/tmp/feedcode-growth-v2/functions/lib/functions/src/growth/core");
const {
  drainGrowthProjection,
  reconcileGrowthProjection,
} = require("/private/tmp/feedcode-growth-v2/functions/lib/functions/src/growth/ingest");
const results = [];
async function check(name, fn) {
  const start = performance.now();
  const details = await fn();
  results.push({
    name,
    status: "PASS",
    durationMs: performance.now() - start,
    ...details,
  });
  console.log("PASS", name);
}
(async () => {
  await check("stops after 20 pages and resumes next invocation", async () => {
    let n = 0;
    assert.deepEqual(
      await drainGrowthProjection(
        async () => ++n < 22,
        () => 0,
      ),
      { pages: 20, stopped: "page-limit" },
    );
    assert.deepEqual(
      await drainGrowthProjection(
        async () => ++n < 22,
        () => 0,
      ),
      { pages: 2, stopped: "settled" },
    );
    assert.equal(n, 22);
  });
  await check("time budget checked between pages", async () => {
    let clock = 0,
      n = 0;
    assert.deepEqual(
      await drainGrowthProjection(
        async () => {
          n++;
          clock += 21000;
          return true;
        },
        () => clock,
      ),
      { pages: 2, stopped: "time-budget" },
    );
    assert.equal(n, 2);
  });
  await check("retry pause stops drain and exceptions propagate", async () => {
    let n = 0;
    assert.equal(
      (
        await drainGrowthProjection(async () => {
          n++;
          return false;
        })
      ).pages,
      1,
    );
    assert.equal(n, 1);
    await assert.rejects(
      () =>
        drainGrowthProjection(async () => {
          throw Error("offline");
        }),
      /offline/,
    );
  });
  const health = db.doc("growthHealth/reconciliation"),
    config = db.doc("growthConfig/current");
  const oldHealth = (await health.get()).data(),
    oldConfig = (await config.get()).data();
  const refs = [];
  try {
    // Isolate a fixed historical scan interval from active browsers and normal trigger delivery.
    const through = Date.now() - 10 * 86400000,
      start = through - 1000;
    const ids = Array.from({ length: 125 }, () =>
      digest({ recovery: randomUUID() }),
    );
    const batch = db.batch();
    for (let i = 0; i < ids.length; i++) {
      const ref = db.doc(`growthEvents/${ids[i]}`);
      refs.push(ref);
      batch.set(ref, {
        invalidated: true,
        receivedAt: start + i,
        expireAt: Timestamp.fromMillis(Date.now() + 86400000),
      });
    }
    await batch.commit();
    await config.set({
      ...oldConfig,
      growthEnabled: true,
      collectionStartedAtMs: start,
    });
    const initial = {
      revision: 0,
      throughReceivedAt: start,
      scanUntil: through,
      cursor: null,
    };
    await check(
      "single pass baseline reads only 50 of 125 events",
      async () => {
        await health.set(initial);
        assert.equal(await reconcileGrowthProjection(), true);
        const s = (await health.get()).data();
        assert.equal(s.cursor[0], start + 49);
        return { records: 50 };
      },
    );
    await check(
      "bounded drain checkpoints all 125 across three pages",
      async () => {
        await health.set(initial);
        const r = await drainGrowthProjection();
        assert.deepEqual(r, { pages: 3, stopped: "settled" });
        const s = (await health.get()).data();
        assert.equal(s.throughReceivedAt, through);
        assert.equal(s.cursor, null);
        return { records: 125, pages: r.pages };
      },
    );
    await check(
      "overlapping reconcilers never move checkpoint backwards",
      async () => {
        await health.set(initial);
        await Promise.all([drainGrowthProjection(), drainGrowthProjection()]);
        const s = (await health.get()).data();
        assert.ok(s.throughReceivedAt >= through);
        assert.equal(s.cursor, null);
      },
    );
    await check(
      "pending poison retry keeps checkpoint and stops after one page",
      async () => {
        await health.set(initial);
        const ref = db.doc(`growthProjectionFailures/${ids[0]}`);
        refs.push(ref);
        await ref.set({
          state: "pending",
          retryAt: Date.now() + 60000,
          attempts: 1,
        });
        const r = await drainGrowthProjection();
        assert.deepEqual(r, { pages: 1, stopped: "settled" });
        assert.deepEqual((await health.get()).data(), initial);
      },
    );
  } finally {
    const batch = db.batch();
    for (const ref of refs) batch.delete(ref);
    await batch.commit();
    if (oldHealth) await health.set(oldHealth);
    else await health.delete();
    if (oldConfig) await config.set(oldConfig);
    else await config.delete();
  }
})()
  .catch((e) => {
    results.push({ status: "FAIL", reason: e.message });
    process.exitCode = 1;
    console.error(e);
  })
  .finally(() =>
    fs.writeFileSync(
      "docs/evidence/feedcode-growth-engagement-v2/recovery-results.json",
      JSON.stringify(
        {
          at: new Date().toISOString(),
          environment:
            "isolated Firebase emulator; invalidated synthetic scan records; not full projection or production throughput",
          results,
        },
        null,
        2,
      ),
    ),
  );
