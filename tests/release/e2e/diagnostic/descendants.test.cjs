"use strict";
const { test, after } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const { EventEmitter } = require("node:events");
const {
  parseStat,
  selectDescendants,
  createAccumulator,
  classifyLine,
  validateReport,
  scanProc,
  createLogReader,
  attachDescendants,
  LIMITS,
} = require("./descendants.cjs");
const { wrapRuntime } = require("./runtime-proxy.cjs");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "descendant-pure-"));
fs.chmodSync(dir, 0o700);
after(() => fs.rmSync(dir, { recursive: true, force: true }));
const units = { pageBytes: 4096, clockTicksPerSecond: 100 };
let serial = 0;
const proc = (
  pid,
  ppid,
  start = 100,
  kind = "NODE_NAME",
  cpu = 10,
  pgid = 10,
) => ({ pid, ppid, pgid, startTicks: start, cpuTicks: cpu, rssPages: 4, kind });
const root = proc(10, 99),
  child = proc(11, 10),
  grandchild = proc(12, 11, 101, "JAVA_NAME");
function stat(p, name = "node") {
  const f = Array(49).fill("0");
  f[0] = String(p.ppid);
  f[1] = String(p.pgid);
  f[10] = String(p.cpuTicks);
  f[18] = String(p.startTicks);
  f[20] = String(p.rssPages);
  return `${p.pid} (${name}) S ${f.join(" ")}\n`;
}
test("Linux stat parser handles spaces and closing parens without persisting command name", () => {
  assert.deepEqual(parseStat(stat(child)), child);
  const parsed = parseStat(stat(child, "SECRET (with) spaces"));
  assert.equal(parsed.kind, "OTHER_NAME");
  assert.ok(!JSON.stringify(parsed).includes("SECRET"));
});
for (const value of [
  "",
  "1 (x) S 1",
  stat({ ...child, startTicks: 0 }),
  stat({ ...child, rssPages: -1 }),
  "x".repeat(4097),
])
  test("stat rejects malformed bounded input " + ++serial, () =>
    assert.throws(() => parseStat(value), /^Error: SCAN_FAILED$/),
  );
test("selection follows PPID across detached process groups and excludes unrelated PID/root", () => {
  assert.deepEqual(
    selectDescendants(
      [grandchild, { ...child, pgid: 11 }, root, proc(20, 1)],
      root,
    ).map((p) => p.pid),
    [12, 11],
  );
});
test("root PID reuse or lost group witness fails closed", () => {
  for (const all of [
    [{ ...root, startTicks: 101 }],
    [{ ...root, pgid: 9 }],
    [],
  ])
    assert.throws(() => selectDescendants(all, root), /ROOT_IDENTITY_LOST/);
});
test("duplicate PIDs rejected", () =>
  assert.throws(() => selectDescendants([root, root], root), /SCAN_FAILED/));
test("unrelated cycles cannot become owned descendants", () =>
  assert.equal(
    selectDescendants([root, proc(20, 21), proc(21, 20)], root).length,
    0,
  ));
test("descendant cap is enforced", () =>
  assert.throws(
    () =>
      selectDescendants(
        [root, ...Array.from({ length: 129 }, (_, i) => proc(100 + i, 10))],
        root,
      ),
    /DESCENDANT_CAP/,
  ));
test("aggregate sums current descendants only and CPU survives identity reuse honestly", () => {
  const a = createAccumulator(root, units);
  a.add([root, child, grandchild], 0);
  a.add(
    [root, { ...child, cpuTicks: 15 }, proc(12, 11, 200, "NODE_NAME", 900)],
    1000,
  );
  assert.equal(a.rows[1].rssBytes, 32768);
  assert.equal(a.rows[1].cpuDeltaTicksObserved, 5);
  assert.equal(a.rows[1].firstSeenCount, 1);
  assert.equal(a.rows[1].disappearedCount, 1);
  assert.equal(a.identities.length, 3);
});
test("same-identity CPU rollback is not silently clamped", () => {
  const a = createAccumulator(root, units);
  a.add([root, child], 0);
  assert.throws(
    () => a.add([root, { ...child, cpuTicks: 0 }], 1),
    /SCAN_FAILED/,
  );
});
test("reparented descendants disappear and cannot imply exact exit", () => {
  const a = createAccumulator(root, units);
  a.add([root, child], 0);
  a.add([root, { ...child, ppid: 1 }], 1000);
  assert.equal(a.rows[1].count, 0);
  assert.equal(a.rows[1].disappearedCount, 1);
});
test("row and identity caps bound cumulative storage", () => {
  const a = createAccumulator(root, units);
  for (let i = 0; i < LIMITS.rows; i++) a.add([root], i);
  assert.throws(() => a.add([root], 901), /ROW_CAP/);
  const b = createAccumulator(root, units);
  for (let i = 0; i < 512; i++)
    b.add([root, { ...child, startTicks: i + 100 }], i);
  assert.throws(
    () => b.add([root, { ...child, startTicks: 999 }], 513),
    /IDENTITY_CAP/,
  );
});
test("sanitizer projects known log stages only", () => {
  assert.deepEqual(
    classifyLine(
      "[error] Failed to handle request for function us-central1-getStudioCommunityCase",
    ),
    { op: "getStudioCommunityCase", stage: "START_REQUEST_FAILED" },
  );
  assert.equal(classifyLine("SECRET auth payload"), null);
  const v = classifyLine(
    "[error] Failed to start functions in /SECRET: Failed to load function.",
  );
  assert.equal(v.stage, "WORKER_READY_DEADLINE");
  assert.ok(!JSON.stringify(v).includes("SECRET"));
  assert.equal(
    classifyLine(
      "[debug] [worker-us-central1-getStudioCommunityCase-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa] IDLE",
    ).stage,
    "WORKER_IDLE_LOG",
  );
});
test("proc filesystem fixture only uses bounded stat paths", () => {
  const base = path.join(dir, "proc");
  fs.mkdirSync(base);
  for (const p of [root, child, grandchild]) {
    fs.mkdirSync(path.join(base, String(p.pid)));
    fs.writeFileSync(path.join(base, String(p.pid), "stat"), stat(p));
  }
  fs.mkdirSync(path.join(base, "net"));
  assert.equal(scanProc(base).length, 3);
});
test("log reader incrementally discards raw data and rejects replacement/truncation", () => {
  const file = path.join(dir, "log");
  fs.writeFileSync(
    file,
    "SECRET\n[error] Failed to handle request for function us-central1-getStudioCommunityCase\n",
  );
  const read = createLogReader(file);
  assert.equal(read().events.length, 1);
  assert.equal(read().events.length, 0);
  fs.writeFileSync(file, "");
  assert.throws(read, /LOG_CHANGED/);
});
test("log symlink rejected", () => {
  const file = path.join(dir, "link");
  fs.symlinkSync(path.join(dir, "log"), file);
  assert.throws(createLogReader(file), /LOG_CHANGED/);
});
function mock({
  hang = false,
  error = false,
  failTerminate = false,
  now = () => 0,
  rows = [root, child],
  logEvents = [],
} = {}) {
  const worker = new EventEmitter();
  worker.postMessage = () => {
    if (error) throw Error("SECRET");
    if (!hang)
      queueMicrotask(() =>
        worker.emit("message", {
          all: rows,
          logs: { events: logEvents, backlog: false },
        }),
      );
  };
  worker.terminate = async () => {
    if (failTerminate) throw Error("SECRET");
    return 0;
  };
  const output = path.join(dir, `report-${++serial}.json`);
  const owner = { pid: 10, stop: async () => {} };
  const sample = attachDescendants(
    { owner, log: path.join(dir, "log"), output },
    { makeWorker: () => worker, units, parentPid: 99, now },
  );
  return { sample, worker, output };
}
test("collector final sample and idempotent bounded cleanup use strict safe schema", async () => {
  const f = mock();
  await new Promise((r) => setImmediate(r));
  const first = f.sample.stop(),
    second = f.sample.stop();
  assert.equal(first, second);
  const report = await first;
  assert.equal(validateReport(report), true);
  assert.equal(report.coverage, "COLLECTED_DIAGNOSTIC_ONLY");
  assert.equal(report.rows.length, 2);
  assert.equal(fs.statSync(f.output).mode & 0o777, 0o600);
});
test("hung scan deadline produces incomplete receipt without blocking owner cleanup", async () => {
  const f = mock({ hang: true });
  const start = Date.now();
  const r = await f.sample.stop();
  assert.ok(Date.now() - start < 1200);
  assert.ok(r.reasons.includes("SCAN_DEADLINE"));
  assert.equal(r.coverage, "INCOMPLETE");
});
test("sync worker failure remains sanitized and finalizable", async () => {
  const f = mock({ error: true });
  const r = await f.sample.stop();
  assert.ok(r.reasons.includes("WORKER_ERROR"));
  assert.ok(!fs.readFileSync(f.output, "utf8").includes("SECRET"));
});
test("termination failure invalidates completeness", async () => {
  const f = mock({ failTerminate: true });
  const r = await f.sample.stop();
  assert.equal(r.cleanup, "FAILED");
  assert.ok(r.reasons.includes("CLEANUP_FAILED"));
});
test("first scan requires expected parent identity", async () => {
  const f = mock({ rows: [{ ...root, ppid: 88 }, child] });
  const r = await f.sample.stop();
  assert.ok(r.reasons.includes("ROOT_IDENTITY_LOST"));
});
test("write failure does not overwrite reserved evidence", async () => {
  const f = mock();
  fs.writeFileSync(f.output, "SECRET");
  await assert.rejects(
    f.sample.stop(),
    /^Error: DESCENDANT_RECEIPT_WRITE_FAILED$/,
  );
  assert.equal(fs.readFileSync(f.output, "utf8"), "SECRET");
});
test("validator denies extras, malformed units, count contradictions and success without rows", async () => {
  const f = mock();
  const r = await f.sample.stop();
  for (const change of [
    (r) => (r.headers = "SECRET"),
    (r) => (r.identities[0].argv = "SECRET"),
    (r) => (r.rows[0].count = 200),
    (r) => (r.units.pageBytes = 0),
    (r) => (r.rows = []),
    (r) =>
      r.events.push({
        observedMs: 1,
        op: "UNKNOWN_OPERATION",
        stage: "HANDLER_BEGIN",
      }),
    (r) => r.reasons.push("SECRET"),
  ]) {
    const x = structuredClone(r);
    change(x);
    assert.equal(validateReport(x), false);
  }
});
function baseFake() {
  let launches = 0,
    stops = 0;
  return {
    base: {
      assertAllocation: () => {},
      launch: () => {
        launches++;
        return {
          pid: 10,
          done: Promise.resolve(),
          wait: async () => ({ code: 0 }),
          stop: async () => {
            stops++;
          },
          finished: false,
        };
      },
    },
    counts: () => ({ launches, stops }),
  };
}
const args = [
  "firebase.js",
  "emulators:start",
  "--project",
  "demo-satsuniccode",
];
const options = { env: {}, log: path.join(dir, "emulator.log") };
test("runtime wrapper observes emulator only and never changes target arguments", async () => {
  const f = baseFake();
  let attached = 0;
  const b = wrapRuntime(f.base, dir, () => {
    attached++;
    return { stop: async () => {} };
  });
  await b.launch("node", ["test"], { log: path.join(dir, "tests.log") }).stop();
  await b.launch("node", args, options).stop();
  assert.equal(attached, 1);
  assert.deepEqual(f.counts(), { launches: 2, stops: 2 });
});
test("diagnostic setup or disposal failure cannot bypass original owner stop", async () => {
  for (const attach of [
    () => {
      throw Error("SECRET");
    },
    () => ({
      stop: async () => {
        throw Error("SECRET");
      },
    }),
  ]) {
    const f = baseFake();
    const p = wrapRuntime(f.base, dir, attach).launch("node", args, options);
    await assert.rejects(p.stop(), /DESCENDANT_DIAGNOSTIC_INCOMPLETE/);
    assert.equal(f.counts().stops, 1);
  }
});
test("inspect mode, timeout override, non-demo identity and duplicate attachment fail closed", () => {
  for (const [a, o] of [
    [args, { ...options, env: { FUNCTIONS_DISCOVERY_TIMEOUT: "60" } }],
    [[...args, "--inspect-functions"], options],
    [
      args.map((x) => (x === "demo-satsuniccode" ? "real-project" : x)),
      options,
    ],
  ]) {
    const f = baseFake();
    assert.throws(
      () => wrapRuntime(f.base, dir).launch("node", a, o),
      /UNREVIEWED_EMULATOR_MODE/,
    );
    assert.equal(f.counts().launches, 0);
  }
});
test("reused ancestor PID cannot adopt an older unrelated process", () =>
  assert.throws(
    () => selectDescendants([root, proc(11, 10, 200), proc(12, 11, 150)], root),
    /SCAN_FAILED/,
  ));
test("missing log is initially pending and becomes readable when CLI creates it", () => {
  const file = path.join(dir, "late-log");
  const read = createLogReader(file);
  assert.equal(read().unavailable, true);
  fs.writeFileSync(
    file,
    "[debug] [worker-pool] addWorker(us-central1-getStudioCommunityCase)\n",
  );
  assert.equal(read().events[0].stage, "WORKER_ADDED_LOG");
});
test("duplicate emulator attachment fails before second launch", async () => {
  const f = baseFake();
  const b = wrapRuntime(f.base, dir, () => ({ stop: async () => {} }));
  const p = b.launch("node", args, options);
  assert.throws(
    () => b.launch("node", args, options),
    /DUPLICATE_EMULATOR_DIAGNOSTIC/,
  );
  await p.stop();
  assert.equal(f.counts().launches, 1);
});
test("invalid proc units fail before worker creation", () => {
  let created = false;
  assert.throws(
    () =>
      attachDescendants(
        {
          owner: { pid: 10, stop() {} },
          log: path.join(dir, "log"),
          output: path.join(dir, "bad"),
        },
        {
          units: { pageBytes: 0, clockTicksPerSecond: 100 },
          makeWorker: () => {
            created = true;
          },
        },
      ),
    /INVALID_PROC_UNITS/,
  );
  assert.equal(created, false);
});
test("log cap and oversized line are bounded failures", () => {
  const file = path.join(dir, "biglog");
  fs.writeFileSync(file, "x".repeat(8193));
  assert.equal(createLogReader(file)().reason, "LOG_LINE_LIMIT");
  fs.truncateSync(file, LIMITS.logBytes + 1);
  assert.throws(createLogReader(file), /LOG_LIMIT/);
});
test("genuinely absent log at disposal is incomplete, not a clean collection", async () => {
  const f = mock();
  f.worker.postMessage = () =>
    queueMicrotask(() =>
      f.worker.emit("message", {
        all: [root, child],
        logs: { events: [], backlog: false, unavailable: true },
      }),
    );
  const r = await f.sample.stop();
  assert.ok(r.reasons.includes("LOG_UNAVAILABLE"));
  assert.equal(r.coverage, "INCOMPLETE");
});
test("pinned logger metadata suffix is dropped before exact stage matching", () => {
  for (const text of [
    "[worker-pool] addWorker(us-central1-getStudioCommunityCase)",
    "[worker-us-central1-getStudioCommunityCase-aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa] IDLE",
    "Failed to handle request for function us-central1-getStudioCommunityCase",
  ]) {
    const value = classifyLine(text + ' {"metadata":{"message":"SECRET"}}');
    assert(value);
    assert.ok(!JSON.stringify(value).includes("SECRET"));
  }
});
test("oversized partial line is discarded with explicit loss and later markers still observed", () => {
  const file = path.join(dir, "partial-large-log");
  fs.writeFileSync(file, "x".repeat(9000));
  const read = createLogReader(file);
  assert.equal(read().reason, "LOG_LINE_LIMIT");
  fs.appendFileSync(file, "x".repeat(9000));
  assert.equal(read().reason, "LOG_LINE_LIMIT");
  fs.appendFileSync(
    file,
    "\n[debug] [worker-pool] addWorker(us-central1-getStudioCommunityCase)\n",
  );
  const r = read();
  assert.equal(r.reason, "LOG_LINE_LIMIT");
  assert.equal(r.events[0].stage, "WORKER_ADDED_LOG");
});
