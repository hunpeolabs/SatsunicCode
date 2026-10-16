const {
  TEXT,
  writePublishedWebEnv,
  verifyPublishedWebEnv,
  assertBytes: assertWebEnvBytes,
} = require("./published-web-env.cjs");
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const {
  createAllocation,
  assertAllocation,
  freePorts,
  launch,
  cleanupOwned,
  delay,
} = require("./runtime.cjs");
const {
  inventory,
  validateInventory,
  getLane,
  portabilityIssues,
} = require("./inventory.cjs");
const {
  verifyResults,
  verifyReceipt,
  sealDigest,
  verifyBundle,
  fixtureProof,
  sourceFiles,
  builtWebSeal,
  hash,
} = require("./evidence.cjs");
const { options, portsFor } = require("./run-lane.cjs");
test("portable owned allocations reject unmarked, wrong kind, altered marker and symlinks", () => {
  const dir = createAllocation("published"),
    link = dir + "-alias";
  try {
    assert.equal(assertAllocation(dir, "published"), dir);
    assert.throws(() => assertAllocation(dir, "editorial"));
    fs.symlinkSync(dir, link, "dir");
    assert.throws(() => assertAllocation(link, "published"));
    fs.writeFileSync(
      path.join(dir, ".owned-e2e.json"),
      JSON.stringify({
        format: "feedcode-owned-e2e-v1",
        kind: "published",
        project: "satsuniccode",
      }),
    );
    assert.throws(() => assertAllocation(dir, "published"));
    assert.throws(() => assertAllocation(os.tmpdir(), "published"));
  } finally {
    fs.rmSync(link, { force: true });
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("inventory covers every spec exactly once and fixes CDP engine", () => {
  validateInventory();
  const copy = structuredClone(inventory);
  copy.lanes.general.specs.push(copy.lanes["execution-panel"].specs[0]);
  assert.throws(() => validateInventory(copy), /DUPLICATE/);
  assert.throws(
    () =>
      validateInventory(inventory, [
        "new-unassigned.spec.ts",
        ...Object.values(inventory.lanes).flatMap((l) => l.specs),
      ]),
    /UNASSIGNED/,
  );
  assert.throws(() => getLane("native-observers", "firefox"));
  assert.equal(getLane("ai-native", "firefox").browsers[0], "firefox");
});
const report = (status = "passed") => ({
  suites: [
    {
      specs: [
        {
          file: "demo.spec.ts",
          title: "case",
          tests: [
            {
              projectName: "chromium",
              expectedStatus: "passed",
              status: "expected",
              results: [{ status }],
            },
          ],
        },
      ],
    },
  ],
});
test("coverage rejects skip, retry, missing discovery, extra tests and global errors", () => {
  const discovery = report();
  discovery.suites[0].specs[0].tests[0].results = [];
  assert.equal(
    verifyResults(discovery, report(), ["demo.spec.ts"], "chromium").tests,
    1,
  );
  assert.throws(
    () =>
      verifyResults(discovery, report("skipped"), ["demo.spec.ts"], "chromium"),
    /SKIPPED/,
  );
  const retry = report();
  retry.suites[0].specs[0].tests[0].results.push({ status: "passed" });
  assert.throws(() =>
    verifyResults(discovery, retry, ["demo.spec.ts"], "chromium"),
  );
  assert.throws(
    () => verifyResults(discovery, report(), ["missing.spec.ts"], "chromium"),
    /NOT_DISCOVERED/,
  );
  assert.throws(
    () =>
      verifyResults(
        discovery,
        { ...report(), errors: [{ message: "hook failed" }] },
        ["demo.spec.ts"],
        "chromium",
      ),
    /GLOBAL/,
  );
  assert.throws(
    () => verifyResults({ suites: [] }, report(), ["demo.spec.ts"], "chromium"),
    /EMPTY/,
  );
});
test("aggregate contract rejects discovery-only, stale source, missing cleanup and failed totals", () => {
  const seal = { a: "b" },
    r = {
      format: "feedcode-e2e-lane-receipt-v1",
      runId: "contract-attempt-1",
      lane: "execution-panel",
      browser: "chromium",
      status: "PASSED",
      discoveryOnly: false,
      cleanup: "FREE_BIND_VERIFIED",
      inputDigest: sealDigest(seal),
      endInputDigest: sealDigest(seal),
      counts: { tests: 1, passed: 1, failed: 0, skipped: 0, flaky: 0 },
      totalMs: 25,
      totalSeconds: 0.025,
    };
  assert.equal(verifyReceipt(r, seal, "contract-attempt-1"), true);
  for (const delta of [
    { discoveryOnly: true },
    { cleanup: "FAILED" },
    { inputDigest: "old" },
    { status: "FAILED" },
    { totalSeconds: 25 },
    { runId: "another-attempt" },
  ])
    assert.throws(() =>
      verifyReceipt({ ...r, ...delta }, seal, "contract-attempt-1"),
    );
});
test("only explicit lanes/browsers and fresh output directories; known port sets", () => {
  assert.throws(() =>
    options(["general", "--browser", "webkit", "--report-dir", "out"]),
  );
  assert.throws(() => options(["general", "--browser", "chromium"]));
  assert.throws(() =>
    options(["general", "--browser", "chromium", "--unknown"]),
  );
  assert.equal(
    options([
      "general",
      "--browser",
      "chromium",
      "--list",
      "--run-id",
      "contract-attempt-1",
      "--report-dir",
      "out",
    ]).list,
    true,
  );
  assert.ok(portsFor("studio-publishing").includes(28714));
  assert.ok(portsFor("published-sdk").includes(28613));
});
test("occupied port is rejected and owned process cleanup releases its socket", async () => {
  const dir = createAllocation("lane");
  let proc;
  try {
    const net = require("node:net"),
      server = net.createServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = server.address().port;
    await assert.rejects(freePorts([port]));
    await new Promise((resolve) => server.close(resolve));
    proc = launch(
      process.execPath,
      [
        "-e",
        `require('net').createServer().listen(${port},'127.0.0.1');setInterval(()=>{},1000)`,
      ],
      { log: path.join(dir, "child.log") },
    );
    const { ready } = require("./runtime.cjs");
    await ready(
      async () => {
        try {
          await freePorts([port]);
          return false;
        } catch {
          return true;
        }
      },
      { process: proc, timeoutMs: 3000 },
    );
    await proc.stop();
    await freePorts([port]);
  } finally {
    if (proc) await proc.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("bounded portability scan is deterministic and surfaces obsolete adapters", () => {
  const lane = { specs: ["projects-data.spec.ts"] };
  const issues = portabilityIssues(
    lane,
    () =>
      `const path="/@fs/Users/example/repo/file.ts"; page.route("**/src/firebase.ts"); body.replace("old","new");`,
  );
  assert.ok(issues.some((i) => i.reason === "DEVELOPER_ABSOLUTE_PATH"));
  assert.ok(issues.some((i) => i.reason.includes("REWRITE_STALE")));
  assert.deepEqual(
    portabilityIssues(lane, () => `const origin="http://127.0.0.1:5345";`),
    [],
  );
});

test("cleanup attempts every owned group after a failure", async () => {
  const calls = [];
  await assert.rejects(
    cleanupOwned(
      [
        {
          stop: async () => {
            calls.push("last");
          },
        },
        {
          stop: async () => {
            calls.push("failed");
            throw Error("lost");
          },
        },
        {
          stop: async () => {
            calls.push("first");
          },
        },
      ],
      [],
    ),
    /OWNED_CLEANUP_FAILED:lost/,
  );
  assert.deepEqual(calls, ["first", "failed", "last"]);
});
test("stable supervisor retains PGID after target exits; cleanup is idempotent", async () => {
  const dir = createAllocation("lane");
  let p;
  try {
    p = launch(process.execPath, ["-e", "process.exit(0)"], {
      log: path.join(dir, "owner.log"),
    });
    assert.equal((await p.wait()).code, 0);
    assert.equal(p.finished, true);
    process.kill(p.pid, 0);
    await p.stop();
    await p.stop();
    assert.throws(
      () => process.kill(p.pid, 0),
      (e) => e.code === "ESRCH",
    );
  } finally {
    if (p) await p.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("deadline and lost supervisor cannot signal a historical process group", async () => {
  const dir = createAllocation("lane");
  let p;
  try {
    p = launch(process.execPath, ["-e", "setInterval(()=>{},1000)"], {
      log: path.join(dir, "owner.log"),
      timeoutMs: 30,
    });
    await assert.rejects(p.wait(), /DEADLINE/);
    await p.stop();
    const lost = launch(process.execPath, ["-e", "setInterval(()=>{},1000)"], {
      log: path.join(dir, "lost.log"),
    });
    process.kill(-lost.pid, "SIGKILL");
    await assert.rejects(lost.wait(), /OWNER_LOST/);
    await delay(10);
    await assert.rejects(lost.stop(), /OWNER_LOST/);
  } finally {
    if (p) await p.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("source seal excludes Python cache and logs, retains runner code", () => {
  const dir = createAllocation("lane");
  try {
    fs.mkdirSync(path.join(dir, "runner/__pycache__"), { recursive: true });
    fs.writeFileSync(path.join(dir, "runner/runner.py"), "pass");
    fs.writeFileSync(path.join(dir, "runner/__pycache__/runner.pyc"), "cache");
    fs.writeFileSync(path.join(dir, "runner/debug.log"), "noise");
    assert.deepEqual(sourceFiles(dir, "runner"), ["runner/runner.py"]);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("bundle verifier rejects copied cross-lane receipt and modified result bytes", () => {
  const dir = createAllocation("lane"),
    lane = "execution-panel",
    browser = "chromium",
    seal = { source: "hash" };
  try {
    const d = report(),
      result = report();
    for (const doc of [d, result])
      doc.suites[0].specs[0].file = "dsa-execution-panel.spec.ts";
    d.suites[0].specs[0].tests[0].results = [];
    const r = {
      format: "feedcode-e2e-lane-receipt-v1",
      runId: "contract-attempt-1",
      lane,
      browser,
      status: "PASSED",
      discoveryOnly: false,
      cleanup: "FREE_BIND_VERIFIED",
      inputDigest: sealDigest(seal),
      endInputDigest: sealDigest(seal),
      counts: verifyResults(
        d,
        result,
        ["dsa-execution-panel.spec.ts"],
        browser,
      ),
      totalMs: 25,
      totalSeconds: 0.025,
      evidenceDirectory: `${lane}-${browser}-evidence`,
    };
    const bundle = path.join(dir, r.evidenceDirectory);
    fs.mkdirSync(bundle);
    for (const [name, value] of [
      ["discovery.json", d],
      ["results.json", result],
      ["input-seal.json", seal],
    ])
      fs.writeFileSync(path.join(bundle, name), JSON.stringify(value));
    r.evidenceHashes = {
      discovery: hash(fs.readFileSync(path.join(bundle, "discovery.json"))),
      results: hash(fs.readFileSync(path.join(bundle, "results.json"))),
    };
    assert.equal(
      verifyBundle(dir, lane, browser, seal, r, "contract-attempt-1"),
      r,
    );
    assert.throws(
      () =>
        verifyBundle(dir, "real-app", browser, seal, r, "contract-attempt-1"),
      /WRONG_LANE/,
    );
    fs.appendFileSync(path.join(bundle, "results.json"), " ");
    assert.throws(
      () => verifyBundle(dir, lane, browser, seal, r, "contract-attempt-1"),
      /HASH_MISMATCH/,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("cleanup reclaims descendants after the target exits without releasing its socket", async () => {
  const dir = createAllocation("lane");
  let p;
  try {
    const net = require("node:net"),
      server = net.createServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = server.address().port;
    await new Promise((resolve) => server.close(resolve));
    const descendant = `require('net').createServer().listen(${port},'127.0.0.1');setInterval(()=>{},1000);`;
    const target = `require('child_process').spawn(process.execPath,['-e',${JSON.stringify(descendant)}],{stdio:'ignore'});process.exit(0);`;
    p = launch(process.execPath, ["-e", target], {
      log: path.join(dir, "tree.log"),
    });
    assert.equal((await p.wait()).code, 0);
    const { ready } = require("./runtime.cjs");
    await ready(
      async () => {
        try {
          await freePorts([port]);
          return false;
        } catch {
          return true;
        }
      },
      { timeoutMs: 3000 },
    );
    await cleanupOwned([p], [port]);
    await freePorts([port]);
  } finally {
    if (p) await p.stop();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("fixture proof binds actual compiled bytes and rejects byte drift", () => {
  const dir = createAllocation("published");
  try {
    writePublishedWebEnv(dir, {});
    fs.mkdirSync(path.join(dir, "functions"));
    for (const [file, bytes] of [
      ["fixture.cjs", "module.exports={owned:true}"],
      ["index.cjs", "require('./fixture.cjs')"],
      ["package.json", "{}"],
    ])
      fs.writeFileSync(path.join(dir, "functions", file), bytes);
    fs.writeFileSync(
      path.join(dir, "backend-input-manifest.json"),
      JSON.stringify({
        compiledFixtureSha256: hash(
          fs.readFileSync(path.join(dir, "functions/fixture.cjs")),
        ),
      }),
    );
    fs.writeFileSync(path.join(dir, "app-input-manifest.json"), "{}");
    assert.equal(
      fixtureProof(dir, "published").compiledFiles["functions/fixture.cjs"],
      hash(fs.readFileSync(path.join(dir, "functions/fixture.cjs"))),
    );
    fs.appendFileSync(path.join(dir, "functions/fixture.cjs"), " ");
    assert.throws(
      () => fixtureProof(dir, "published"),
      /COMPILED_BUNDLE_MISMATCH/,
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("published web env is explicit and included in fixture proof", () => {
  const dir = createAllocation("published");
  try {
    const proof = writePublishedWebEnv(dir, {});
    assert.deepEqual(proof, {
      path: "web-env/.env.local",
      sha256: hash(Buffer.from(TEXT)),
    });
    assert.equal(
      assertWebEnvBytes(fs.readFileSync(path.join(dir, "web-env/.env.local"))),
      proof.sha256,
    );
    assert.throws(() => writePublishedWebEnv(dir, {}), /EEXIST/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("published web env fails closed on missing/wrong/extra inputs and ambient conflict", () => {
  const dir = createAllocation("published");
  try {
    assert.throws(
      () => fixtureProof(dir, "published"),
      /OWNED_BROWSER_ENV_MISSING/,
    );
    writePublishedWebEnv(dir, {});
    const file = path.join(dir, "web-env/.env.local");
    for (const bad of [
      TEXT.replace("demo-dsa-ui-sdk", "demo-satsuniccode"),
      TEXT.replace("28613", "8080"),
      TEXT + "UNREVIEWED=value\n",
    ]) {
      fs.writeFileSync(file, bad);
      assert.throws(() => verifyPublishedWebEnv(dir, {}), /BYTES_MISMATCH/);
    }
    fs.writeFileSync(file, TEXT);
    assert.throws(
      () => verifyPublishedWebEnv(dir, { VITE_FIREBASE_ENV: "production" }),
      /AMBIENT_CONFLICT/,
    );
    assert.throws(
      () =>
        verifyPublishedWebEnv(dir, {
          VITE_FIREBASE_FIRESTORE_EMULATOR_PORT: "8080",
        }),
      /AMBIENT_CONFLICT/,
    );
    fs.writeFileSync(
      path.join(dir, "web-env/.env.development.local"),
      "VITE_FIREBASE_ENV=production\n",
    );
    assert.throws(() => verifyPublishedWebEnv(dir, {}), /EXTRA_FILE/);
    fs.unlinkSync(path.join(dir, "web-env/.env.development.local"));
    fs.unlinkSync(file);
    fs.symlinkSync(path.join(dir, ".owned-e2e.json"), file);
    assert.throws(() => verifyPublishedWebEnv(dir, {}), /PATH_INVALID/);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("visualizer/editor use three engines, dedicated ports and require actual built workers", () => {
  for (const name of ["visualizer", "editor"]) {
    assert.deepEqual(getLane(name, "webkit").browsers, [
      "chromium",
      "firefox",
      "webkit",
    ]);
    assert.deepEqual(portsFor(name), [28861, 28862]);
    assert.throws(
      () => verifyReceipt({ lane: name }, {}, "run"),
      /BUILT_WEB_EVIDENCE_REQUIRED/,
    );
  }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "built-editor-contract-"));
  try {
    fs.mkdirSync(path.join(dir, "apps/web/dist/assets"), { recursive: true });
    fs.writeFileSync(
      path.join(dir, "apps/web/dist/discovery-shell.json"),
      "{}",
    );
    assert.throws(() => builtWebSeal(dir), /REAL_BUILT_EDITOR_REQUIRED/);
    const worker = path.join(
      dir,
      "apps/web/dist/assets/format-code.worker-test.js",
    );
    fs.writeFileSync(worker, "first");
    const before = builtWebSeal(dir);
    fs.writeFileSync(worker, "changed");
    assert.notDeepEqual(builtWebSeal(dir), before);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
