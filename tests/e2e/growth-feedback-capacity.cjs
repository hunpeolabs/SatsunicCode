/* Bounded local probe, never a production load generator. */
process.env.FUNCTIONS_EMULATOR = "true";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:19427";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:18427";
process.env.GCLOUD_PROJECT = "demo-feedcode-growth";
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  { randomUUID } = require("node:crypto");
require("firebase-admin/app").initializeApp({
  projectId: "demo-feedcode-growth",
});
const db = require("firebase-admin/firestore").getFirestore(),
  samples = [],
  events = [];
const result = {
  at: new Date().toISOString(),
  environment: "isolated demo emulator",
  phase: "HTTP ingest acknowledgement",
  clients: 4,
  batchesPerClient: 10,
  eventsPerBatch: 20,
  providerCost: "NOT_VERIFIED",
  productionCapacity: "NOT_VERIFIED",
};
async function call(name, data) {
  const r = await fetch(
    `http://127.0.0.1:15427/demo-feedcode-growth/us-central1/${name}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ data }),
      signal: AbortSignal.timeout(60000),
    },
  );
  const v = await r.json();
  if (v.error) throw Error(v.error.status);
  return v.result;
}
(async () => {
  const sessions = [];
  for (let i = 0; i < 4; i++)
    sessions.push(
      await call("createGrowthSession", {
        requestId: randomUUID(),
        browserNonce: randomUUID(),
        consentVersion: "v1",
        source: "direct",
      }),
    );
  const started = performance.now();
  await Promise.all(
    sessions.map(async (s) => {
      for (let i = 0; i < 10; i++) {
        const q = {
          requestId: randomUUID(),
          sessionCapability: s.sessionCapability,
          events: Array.from({ length: 20 }, () => ({
            eventId: randomUUID(),
            kind: "open",
            feature: "projects",
          })),
        };
        const t = performance.now();
        await call("ingestGrowthEvents", q);
        samples.push(performance.now() - t);
        events.push(...q.events);
      }
    }),
  );
  result.elapsedMs = performance.now() - started;
  result.ingestedEvents = events.length;
  assert.equal(events.length, 800);
  assert.equal(samples.length, 40);
  const ids = [];
  for (const s of sessions) {
    const rows = await db
      .collection("growthEvents")
      .where("sessionId", "==", s.sessionCapability.split(".")[0])
      .get();
    assert.equal(rows.size, 200);
    ids.push(...rows.docs.map((d) => d.id));
  }
  const projectionStart = performance.now(),
    deadline = Date.now() + 210000;
  let applied = 0,
    tick = 0;
  const {
    drainGrowthProjection,
  } = require("/private/tmp/feedcode-growth-v2/functions/lib/functions/src/growth/ingest");
  do {
    if (++tick % 5 === 0) await drainGrowthProjection();
    applied = 0;
    for (let i = 0; i < ids.length; i += 200) {
      const rows = await db.getAll(
        ...ids.slice(i, i + 200).map((id) => db.doc(`growthApplied/v1_${id}`)),
      );
      applied += rows.filter((d) => d.data()?.outcome === "applied").length;
    }
    if (applied === 800) break;
    await new Promise((r) => setTimeout(r, 1000));
  } while (Date.now() < deadline);
  result.projectionWaitMs = performance.now() - projectionStart;
  result.recovery =
    "real reconciliation helper invoked locally, two-minute source lag retained; not scheduler delivery";
  result.appliedEvents = applied;
  assert.equal(applied, 800);
  result.status = "PASS";
})()
  .catch((e) => {
    result.status = "FAIL";
    result.reason = e.message;
    process.exitCode = 1;
  })
  .finally(() => {
    samples.sort((a, b) => a - b);
    result.samplesMs = samples;
    result.sampleP50 = samples[Math.ceil(samples.length * 0.5) - 1] ?? null;
    result.sampleP95 = samples[Math.ceil(samples.length * 0.95) - 1] ?? null;
    result.sampleP99 = samples[Math.ceil(samples.length * 0.99) - 1] ?? null;
    fs.writeFileSync(
      "docs/evidence/feedcode-growth-engagement-v2/capacity-results.json",
      JSON.stringify(result, null, 2),
    );
    console.log(JSON.stringify({ ...result, samplesMs: undefined }));
  });
