// Local transport/decoder benchmark only. No provider, credentials or learner execution.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const { performance } = require("node:perf_hooks");
const root = path.resolve(__dirname, "..");
const { decodeJsonRunnerFrame } = require(path.join(root, "functions/lib/functions/src/execution/runner-protocol.js"));
const { summarizeExecutionTimings } = require(path.join(root, "functions/lib/functions/src/execution/performance.js"));
const rows = [];
for (const count of [1, 20, 256]) {
  const bytes = new Uint8Array(16 + count * 264), view = new DataView(bytes.buffer);
  bytes.set([68,83,65,74,48,48,48,49]); view.setUint16(8, count);
  const schedule = Array.from({length: count}, (_, i) => `case-${String(i).padStart(4, "0")}`);
  for (let i = 0, at = 16; i < count; i++, at += 264) {
    view.setUint16(at, i); view.setUint32(at + 4, 256); bytes.fill(32, at + 8, at + 264);
  }
  for (let i = 0; i < 50; i++) decodeJsonRunnerFrame(bytes, schedule, new Uint8Array());
  const samples = [];
  for (let i = 0; i < 1000; i++) {
    const start = performance.now(); let succeeded = true;
    try { if (decodeJsonRunnerFrame(bytes, schedule, new Uint8Array()).outputs.length !== count) succeeded = false; }
    catch { succeeded = false; }
    samples.push({durationMs: performance.now() - start, succeeded});
  }
  rows.push({caseCount: count, wireBytes: bytes.length, ...summarizeExecutionTimings(samples)});
}
const files = ["functions/src/execution/runner-protocol.ts", "functions/src/execution/performance.ts"];
const evidence = { measuredAt: new Date().toISOString(), environment: "LOCAL_NODE", node: process.version,
  metric: "decodeJsonRunnerFrame only", providerExecution: "NOT_RUN", coldStart: "NOT_MEASURED",
  unit: "milliseconds", warmupIterations: 50, samplesPerCohort: 1000, rows,
  sourceHashes: Object.fromEntries(files.map(f => [f, crypto.createHash("sha256").update(fs.readFileSync(path.join(root, f))).digest("hex")])) };
const target = path.join(root, "docs/evidence/vercel-firebase-dsa-release-v1/local-decoder-benchmark.json");
fs.mkdirSync(path.dirname(target), {recursive: true}); fs.writeFileSync(target, JSON.stringify(evidence, null, 2) + "\n");
console.log(JSON.stringify(evidence));
if (rows.some(r => !r.allSucceeded)) process.exitCode = 1;
