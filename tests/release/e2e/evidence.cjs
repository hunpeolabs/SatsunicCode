const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const { repo, assertAllocation } = require("./runtime.cjs");
const { inventory, validateInventory } = require("./inventory.cjs");
const {
  GENERAL_LANES,
  verifyGeneralRuntime,
} = require("./general-runtime.cjs");
const {
  verifyPublishedWebEnv,
  assertBytes: assertPublishedWebEnvBytes,
} = require("./published-web-env.cjs");
const hash = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
function fixtureProof(directory, kind) {
  assertAllocation(directory, kind);
  if (!["published", "editorial"].includes(kind))
    throw Error("INVALID_FIXTURE_KIND");
  const browserEnvironment =
    kind === "published" ? verifyPublishedWebEnv(directory) : undefined;
  const backendBytes = fs.readFileSync(
    path.join(directory, "backend-input-manifest.json"),
  );
  const appBytes = fs.readFileSync(
    path.join(directory, "app-input-manifest.json"),
  );
  const backend = JSON.parse(backendBytes);
  const compiled = {};
  for (const file of [
    kind === "published" ? "fixture.cjs" : "handlers.cjs",
    "index.cjs",
    "package.json",
  ])
    compiled[`functions/${file}`] = hash(
      fs.readFileSync(path.join(directory, "functions", file)),
    );
  const bundle =
    kind === "published" ? "functions/fixture.cjs" : "functions/handlers.cjs";
  const expected =
    kind === "published"
      ? backend.compiledFixtureSha256
      : backend.compiledSha256;
  if (compiled[bundle] !== expected)
    throw Error("FIXTURE_COMPILED_BUNDLE_MISMATCH");
  const proof = {
    kind,
    backendManifestSha256: hash(backendBytes),
    appManifestSha256: hash(appBytes),
    compiledFiles: compiled,
    ...(browserEnvironment ? { browserEnvironment } : {}),
  };
  const composition = path.join(directory, "synthetic-composition.json");
  if (fs.existsSync(composition))
    proof.syntheticCompositionSha256 = hash(fs.readFileSync(composition));
  return proof;
}
function sourceFiles(base, dir) {
  const out = [];
  for (const e of fs.readdirSync(path.join(base, dir), {
    withFileTypes: true,
  })) {
    if (
      ["__pycache__", "node_modules", ".git", ".cache"].includes(e.name) ||
      /\.(pyc|pyo|log|tsbuildinfo)$/.test(e.name) ||
      e.name === ".DS_Store"
    )
      continue;
    const file = path.posix.join(dir, e.name);
    if (e.isDirectory()) out.push(...sourceFiles(base, file));
    else if (e.isFile()) out.push(file);
  }
  return out;
}
function inputSeal() {
  const files = new Set([
    "package-lock.json",
    "functions/package-lock.json",
    "functions/package.json",
    "package.json",
    "firestore.rules",
    "firebase.json",
    "firestore.indexes.json",
    "storage.rules",
    "database.rules.json",
    "apps/web/index.html",
    "apps/web/studio-test.html",
    "scripts/seed.mjs",
    "scripts/studio-phase2-fixture.mjs",
    "apps/web/vite.config.ts",
    "docs/evidence/first-production-release/dsa-editorial-execution-v2/manifest.json",
    "docs/evidence/first-production-release/editorial-operator-preflight.json",
    "docs/evidence/first-production-release/dsa-editorial-manifest/source-seal.json",
    "docs/evidence/first-production-release/dsa-editorial-manifest/ai-review/applied-content-fixes.json",
  ]);
  function walk(dir) {
    for (const file of sourceFiles(repo, dir)) files.add(file);
  }
  for (const dir of [
    "tests/release/e2e",
    "tests/e2e",
    "tests/fixtures/visualizer",
    "tests/integration",
    "apps/web/src",
    "apps/web/public",
    "content/reference",
    "packages/domain/src",
    "packages/contracts/src",
    "functions/src",
    "functions/runner",
    "content/original",
    "content/private",
  ])
    walk(dir);
  return Object.fromEntries(
    [...files]
      .sort()
      .map((f) => [f, hash(fs.readFileSync(path.join(repo, f)))]),
  );
}
const sealDigest = (seal) => hash(JSON.stringify(seal));
function builtWebSeal(base = repo) {
  const files = sourceFiles(base, "apps/web/dist");
  if (
    !files.includes("apps/web/dist/discovery-shell.json") ||
    !files.some((f) => /format-code\.worker-[^/]+\.js$/.test(f))
  )
    throw Error("REAL_BUILT_EDITOR_REQUIRED");
  return Object.fromEntries(
    files.sort().map((f) => [f, hash(fs.readFileSync(path.join(base, f)))]),
  );
}

function flatten(report) {
  const rows = [];
  function visit(suites) {
    for (const suite of suites ?? []) {
      for (const spec of suite.specs ?? [])
        for (const test of spec.tests ?? [])
          rows.push({
            id: spec.id,
            file: path.basename(spec.file ?? suite.file ?? ""),
            title: spec.title,
            project: test.projectName,
            expectedStatus: test.expectedStatus,
            status: test.status,
            results: test.results ?? [],
          });
      visit(suite.suites);
    }
  }
  visit(report.suites);
  return rows;
}
function verifyResults(discovery, report, specs, browser) {
  if ((discovery.errors?.length ?? 0) || (report.errors?.length ?? 0))
    throw Error("PLAYWRIGHT_GLOBAL_ERRORS");
  const expected = flatten(discovery),
    actual = flatten(report),
    key = (r) => JSON.stringify([r.id ?? r.title, r.file, r.project]);
  if (!expected.length || new Set(expected.map(key)).size !== expected.length)
    throw Error("EMPTY_OR_DUPLICATE_DISCOVERY");
  for (const f of specs)
    if (!expected.some((r) => r.file === f)) throw Error("SPEC_NOT_DISCOVERED");
  if (
    expected.length !== actual.length ||
    [...expected.map(key)].sort().join("\n") !==
      actual.map(key).sort().join("\n")
  )
    throw Error("EXECUTION_DISCOVERY_MISMATCH");
  if (
    actual.some(
      (r) =>
        r.project !== browser ||
        r.expectedStatus !== "passed" ||
        r.status !== "expected" ||
        r.results.length !== 1 ||
        r.results[0].status !== "passed",
    )
  )
    throw Error("SKIPPED_FLAKY_OR_FAILED_TEST");
  return {
    tests: actual.length,
    passed: actual.length,
    failed: 0,
    skipped: 0,
    flaky: 0,
  };
}
function verifyReceipt(r, currentSeal, expectedRunId) {
  const lane = inventory.lanes[r.lane];
  if (
    ["visualizer", "editor"].includes(r.lane) &&
    (!/^[a-f0-9]{64}$/.test(r.builtWebDigest ?? "") ||
      r.endBuiltWebDigest !== r.builtWebDigest)
  )
    throw Error("BUILT_WEB_EVIDENCE_REQUIRED");
  if (
    typeof expectedRunId !== "string" ||
    !expectedRunId ||
    r.runId !== expectedRunId ||
    r.format !== "feedcode-e2e-lane-receipt-v1" ||
    !lane?.browsers.includes(r.browser) ||
    r.status !== "PASSED" ||
    r.discoveryOnly ||
    r.cleanup !== "FREE_BIND_VERIFIED" ||
    r.inputDigest !== sealDigest(currentSeal) ||
    r.endInputDigest !== r.inputDigest ||
    !Number.isSafeInteger(r.counts?.tests) ||
    r.counts.tests <= 0 ||
    r.counts.failed ||
    r.counts.skipped ||
    r.counts.flaky ||
    r.counts.passed !== r.counts.tests
  )
    throw Error("INCOMPLETE_LANE_EVIDENCE");
  if (
    !Number.isFinite(r.totalMs) ||
    r.totalMs < 0 ||
    r.totalSeconds !== r.totalMs / 1000
  )
    throw Error("INVALID_TIMING");
  return true;
}
function verifyBundle(directory, lane, browser, seal, r, expectedRunId) {
  const v = inventory.lanes[lane];
  verifyReceipt(r, seal, expectedRunId);
  if (
    r.lane !== lane ||
    r.browser !== browser ||
    r.evidenceDirectory !== `${lane}-${browser}-evidence`
  )
    throw Error("WRONG_LANE_RECEIPT");
  const evidence = path.join(directory, r.evidenceDirectory);
  const bytes = (name) => fs.readFileSync(path.join(evidence, name));
  if (GENERAL_LANES.includes(lane)) {
    if (
      JSON.stringify(JSON.parse(bytes("general-runtime-proof.json"))) !==
      JSON.stringify(r.generalRuntimeProof)
    )
      throw Error("GENERAL_RUNTIME_PROOF_MISMATCH");
    verifyGeneralRuntime(
      path.join(evidence, "general-runtime-build"),
      r.generalRuntimeProof,
    );
  }
  if (
    ["visualizer", "editor"].includes(lane) &&
    (sealDigest(JSON.parse(bytes("built-web-seal.json"))) !==
      r.builtWebDigest ||
      sealDigest(builtWebSeal()) !== r.builtWebDigest)
  )
    throw Error("BUILT_WEB_PROVENANCE_MISMATCH");
  if (
    hash(bytes("discovery.json")) !== r.evidenceHashes?.discovery ||
    hash(bytes("results.json")) !== r.evidenceHashes?.results ||
    sealDigest(JSON.parse(bytes("input-seal.json"))) !== r.inputDigest
  )
    throw Error("EVIDENCE_HASH_MISMATCH");
  if (
    [
      "published-sdk",
      "real-app",
      "editorial-render",
      "studio-publishing",
    ].includes(lane)
  ) {
    const expectedKind =
      lane === "studio-publishing" ? "editorial" : "published";
    if (
      r.fixtureProof?.kind !== expectedKind ||
      JSON.stringify(JSON.parse(bytes("fixture-proof.json"))) !==
        JSON.stringify(r.fixtureProof)
    )
      throw Error("FIXTURE_PROOF_MISMATCH");
    if (expectedKind === "published") {
      const envHash = assertPublishedWebEnvBytes(bytes("fixture-web-env.env"));
      if (
        r.fixtureProof.browserEnvironment?.path !== "web-env/.env.local" ||
        r.fixtureProof.browserEnvironment.sha256 !== envHash ||
        r.initialFixtureProof?.browserEnvironment?.sha256 !== envHash
      )
        throw Error("FIXTURE_BROWSER_ENV_PROVENANCE_MISMATCH");
    }
    const backendBytes = bytes("fixture-backend-input-manifest.json"),
      appBytes = bytes("fixture-app-input-manifest.json"),
      backend = JSON.parse(backendBytes);
    if (
      hash(backendBytes) !== r.fixtureProof.backendManifestSha256 ||
      hash(appBytes) !== r.fixtureProof.appManifestSha256
    )
      throw Error("FIXTURE_MANIFEST_HASH_MISMATCH");
    const expectedFiles = [
      expectedKind === "published"
        ? "functions/fixture.cjs"
        : "functions/handlers.cjs",
      "functions/index.cjs",
      "functions/package.json",
    ].sort();
    if (
      JSON.stringify(Object.keys(r.fixtureProof.compiledFiles ?? {}).sort()) !==
      JSON.stringify(expectedFiles)
    )
      throw Error("FIXTURE_OUTPUT_SET_MISMATCH");
    for (const file of expectedFiles)
      if (
        hash(bytes(path.join("fixture-build", path.basename(file)))) !==
        r.fixtureProof.compiledFiles[file]
      )
        throw Error("FIXTURE_OUTPUT_BYTES_MISMATCH");
    const compiled =
      expectedKind === "published"
        ? "functions/fixture.cjs"
        : "functions/handlers.cjs";
    if (
      r.fixtureProof.compiledFiles?.[compiled] !==
        (expectedKind === "published"
          ? backend.compiledFixtureSha256
          : backend.compiledSha256) ||
      JSON.stringify(r.fixtureProof.compiledFiles) !==
        JSON.stringify(r.initialFixtureProof?.compiledFiles)
    )
      throw Error("FIXTURE_COMPILED_PROVENANCE_MISMATCH");
  }
  if (require("./studio-segments.cjs").isStudioLane(lane))
    require("./studio-segments.cjs").verifySegments(
      evidence,
      JSON.parse(bytes("discovery.json")),
      JSON.parse(bytes("results.json")),
      JSON.parse(bytes("studio-segments.json")),
      r.inputDigest,
      browser,
      lane,
    );
  const counts = verifyResults(
    JSON.parse(bytes("discovery.json")),
    JSON.parse(bytes("results.json")),
    v.specs,
    browser,
  );
  if (JSON.stringify(counts) !== JSON.stringify(r.counts))
    throw Error("EVIDENCE_COUNTS_MISMATCH");
  return r;
}
function aggregate(directory, expectedRunId) {
  if (typeof expectedRunId !== "string" || !expectedRunId)
    throw Error("EXPLICIT_VALID_RUN_ID_REQUIRED");
  validateInventory();
  const seal = inputSeal(),
    receipts = [];
  for (const [lane, v] of Object.entries(inventory.lanes))
    for (const browser of v.browsers) {
      const r = JSON.parse(
        fs.readFileSync(
          path.join(directory, `${lane}-${browser}.json`),
          "utf8",
        ),
      );
      verifyBundle(directory, lane, browser, seal, r, expectedRunId);
      receipts.push(r);
    }
  return {
    format: "feedcode-e2e-aggregate-v1",
    status: "PASSED_LOCAL_DEMO_ONLY",
    runId: expectedRunId,
    inputDigest: sealDigest(seal),
    lanes: receipts.length,
    tests: receipts.reduce((n, r) => n + r.counts.tests, 0),
    production: "NOT_VERIFIED",
    provider: "NOT_RUN",
  };
}
module.exports = {
  hash,
  fixtureProof,
  sourceFiles,
  inputSeal,
  builtWebSeal,
  sealDigest,
  flatten,
  verifyResults,
  verifyReceipt,
  verifyBundle,
  aggregate,
};
