// Synthetic evidence for the verifier only; never browser/CI acceptance.
import fs from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { execFileSync, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import {
  canonical,
  sha256,
  inventory as fileInventory,
  payloadDigest,
} from "../../scripts/release/core.mjs";
import {
  buildManifest,
  outputSeal,
  packet,
  runKey,
  pairs,
  artifactName,
} from "../../scripts/release/e2e-ci.mjs";
import { verifySuccessorBundles } from "../../scripts/release/successor-bundle.mjs";
import {
  productionOptions,
  validateSource,
} from "../../scripts/production-config.mjs";
import {
  runtimeContractFor,
  BUILD_SERVICE_ACCOUNT,
} from "../../scripts/release/runtime.mjs";
const require = createRequire(import.meta.url),
  harness = require("./e2e/evidence.cjs"),
  laneInventory = require("./e2e/inventory.cjs").inventory,
  GENERAL_LANES = require("./e2e/general-runtime.cjs").GENERAL_LANES,
  studioSegments = require("./e2e/studio-segments.cjs");
const root = process.cwd(),
  directory = process.argv[2];
const write = async (p, v) => {
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, typeof v === "string" ? v : JSON.stringify(v));
};
const revision = execFileSync("git", ["rev-parse", "HEAD"], {
  encoding: "utf8",
}).trim();
const context = {
  repository: "phamhungptithcm/SatsunicCode",
  workflow: ".github/workflows/release.yml",
  sha: revision,
  headSha: revision,
  runId: "100",
  runAttempt: "2",
};
const template =
  '<html><head><!--discovery-head--><script src="/assets/test-abcdefgh.js"></script><link href="/assets/test-abcdefgh.css"></head><body><!--discovery-root--></body></html>';
const web = {
  "discovery-shell.json": JSON.stringify({
    version: 1,
    template,
    sha256: sha256(template),
  }),
  "robots.txt": JSON.parse(
    await fs.readFile("packages/domain/src/discovery/robots.json", "utf8"),
  ).content,
  "assets/test-abcdefgh.js": "fixture",
  "assets/test-abcdefgh.css": "fixture",
  "assets/format-code.worker-abcdefgh.js": "fixture",
};
for (const [name, value] of Object.entries(web))
  await write(path.join(root, "apps/web/dist", name), value);
await write(path.join(root, "functions/lib/functions/src/index.js"), "fixture");
const build = buildManifest(context, outputSeal(), undefined, {
    node: process.version,
    npm: "11.12.1",
  }),
  proof = packet(
    build,
    context,
    "3",
    "a".repeat(64),
    build.outputs,
    build.inputs,
  ),
  key = runKey(proof),
  seal = harness.inputSeal();
await fs.mkdir(path.join(directory, "build"), { recursive: true });
for (const f of Object.keys(build.outputs))
  await write(
    path.join(directory, "build", f),
    await fs.readFile(path.join(root, f), "utf8"),
  );
await write(path.join(directory, "build/.e2e-ci-build.json"), build);
const reports = path.join(directory, "aggregate/reports"),
  artifacts = [];
for (const { lane, browser } of pairs()) {
  const prefix = `${lane}-${browser}`,
    evidence = path.join(reports, `${prefix}-evidence`),
    specs = laneInventory.lanes[lane].specs;
  const report = {
    suites: [
      {
        specs: (studioSegments.isStudioLane(lane)
          ? studioSegments.LANES[lane].groups
              .flatMap((name) => studioSegments.GROUPS[name])
              .map((title) => ({
                file: studioSegments.LANES[lane].spec,
                title,
              }))
          : specs.map((file) => ({ file, title: "synthetic verifier fixture" }))
        ).map(({ file, title }, i) => ({
          id: `fixture-${i}`,
          file,
          title,
          tests: [
            {
              projectName: browser,
              expectedStatus: "passed",
              status: "expected",
              results: [{ status: "passed", retry: 0 }],
            },
          ],
        })),
      },
    ],
    errors: [],
  };
  let results = report,
    segmentProof;
  if (studioSegments.isStudioLane(lane)) {
    segmentProof = {
      format: "feedcode-studio-segments-v2",
      lane,
      segments: [],
      browserMs: 0,
    };
    const reports = [];
    for (const group of studioSegments.plan(report, lane)) {
      const raw = JSON.stringify(group.discovery);
      const segmentDirectory = path.join(
        evidence,
        "studio-segments",
        group.name,
      );
      await write(path.join(segmentDirectory, "discovery.json"), raw);
      await write(path.join(segmentDirectory, "results.json"), raw);
      segmentProof.segments.push({
        name: group.name,
        cleanup: "FREE_BIND_VERIFIED",
        inputDigest: harness.sealDigest(seal),
        endInputDigest: harness.sealDigest(seal),
        ...studioSegments.remaining(segmentProof.browserMs),
        browserMs: 1000,
        discoveryHash: sha256(raw),
        resultsHash: sha256(raw),
      });
      segmentProof.browserMs += 1000;
      reports.push(group.discovery);
    }
    results = studioSegments.merge(reports);
    await write(path.join(evidence, "studio-segments.json"), segmentProof);
    studioSegments.verifySegments(
      evidence,
      report,
      results,
      segmentProof,
      harness.sealDigest(seal),
      browser,
      lane,
    );
    const expectedCount = lane === "general-studio" ? 22 : 10;
    assert.equal(studioSegments.rows(results).length, expectedCount);
    assert.equal(
      new Set(studioSegments.rows(results).map((row) => row.id)).size,
      expectedCount,
    );
  }
  const body = JSON.stringify(report),
    resultBody = JSON.stringify(results);
  await write(path.join(evidence, "discovery.json"), body);
  await write(path.join(evidence, "results.json"), resultBody);
  await write(path.join(evidence, "input-seal.json"), seal);
  const r = {
    format: "feedcode-e2e-lane-receipt-v1",
    runId: key,
    lane,
    browser,
    status: "PASSED",
    cleanup: "FREE_BIND_VERIFIED",
    inputDigest: harness.sealDigest(seal),
    endInputDigest: harness.sealDigest(seal),
    counts: harness.verifyResults(report, results, specs, browser),
    totalMs: (segmentProof?.browserMs ?? 0) + 1,
    totalSeconds: ((segmentProof?.browserMs ?? 0) + 1) / 1000,
    evidenceDirectory: `${prefix}-evidence`,
    evidenceHashes: { discovery: sha256(body), results: sha256(resultBody) },
  };
  if (GENERAL_LANES.includes(lane)) {
    r.generalRuntimeProof = {
      format: "feedcode-general-emulator-snapshot-v1",
      files: { "functions/lib/functions/src/index.js": sha256("fixture") },
    };
    await write(
      path.join(evidence, "general-runtime-proof.json"),
      r.generalRuntimeProof,
    );
    await write(
      path.join(
        evidence,
        "general-runtime-build/functions/lib/functions/src/index.js",
      ),
      "fixture",
    );
  }
  if (["visualizer", "editor"].includes(lane)) {
    const webSeal = harness.builtWebSeal();
    r.builtWebDigest = harness.sealDigest(webSeal);
    r.endBuiltWebDigest = r.builtWebDigest;
    await write(path.join(evidence, "built-web-seal.json"), webSeal);
  }
  if (
    [
      "published-sdk",
      "real-app",
      "editorial-render",
      "studio-publishing",
    ].includes(lane)
  ) {
    const kind = lane === "studio-publishing" ? "editorial" : "published",
      bundle = kind === "editorial" ? "handlers.cjs" : "fixture.cjs";
    const compiledFiles = Object.fromEntries(
      [bundle, "index.cjs", "package.json"]
        .sort()
        .map((f) => [`functions/${f}`, sha256("fixture")]),
    );
    const backend = JSON.stringify({
        [kind === "editorial" ? "compiledSha256" : "compiledFixtureSha256"]:
          sha256("fixture"),
      }),
      app = "{}";
    r.fixtureProof = {
      kind,
      backendManifestSha256: sha256(backend),
      appManifestSha256: sha256(app),
      compiledFiles,
    };
    if (kind === "published") {
      const env = require("./e2e/published-web-env.cjs").TEXT;
      r.fixtureProof.browserEnvironment = {
        path: "web-env/.env.local",
        sha256: sha256(env),
      };
      await write(path.join(evidence, "fixture-web-env.env"), env);
    }
    r.initialFixtureProof = structuredClone(r.fixtureProof);
    await write(path.join(evidence, "fixture-proof.json"), r.fixtureProof);
    await write(
      path.join(evidence, "fixture-backend-input-manifest.json"),
      backend,
    );
    await write(path.join(evidence, "fixture-app-input-manifest.json"), app);
    for (const f of [bundle, "index.cjs", "package.json"])
      await write(path.join(evidence, "fixture-build", f), "fixture");
  }
  await write(path.join(reports, `${prefix}.json`), r);
  await write(path.join(reports, `${prefix}-provenance.json`), proof);
  artifacts.push({
    id: 1000 + artifacts.length,
    name: artifactName(context, lane, browser),
    digest: `sha256:${"a".repeat(64)}`,
    expired: false,
    workflow_run: { id: 100, head_sha: revision },
  });
}
await write(path.join(directory, "aggregate/metadata/artifact-index.json"), {
  context,
  artifacts: artifacts.map(({ id, name, digest }) => ({ id, name, digest })),
});
// Exercise the actual CLI: constructing its output by hand hid stale cardinality.
await write(path.join(root, ".e2e-ci-build.json"), build);
const aggregateCli = () =>
  spawnSync(
    process.execPath,
    ["scripts/release/e2e-ci.mjs", "aggregate", reports],
    {
      cwd: root,
      encoding: "utf8",
      timeout: 15000,
      env: {
        ...process.env,
        GITHUB_REPOSITORY: context.repository,
        GITHUB_SHA: context.sha,
        E2E_WORKFLOW_HEAD_SHA: context.headSha,
        GITHUB_RUN_ID: context.runId,
        GITHUB_RUN_ATTEMPT: context.runAttempt,
        E2E_BUILD_ARTIFACT_ID: "3",
        E2E_BUILD_ARTIFACT_DIGEST: "a".repeat(64),
        E2E_BUILD_MANIFEST_SHA256: sha256(canonical(build)),
        E2E_MATRIX_RESULT: "success",
      },
    },
  );
const identityReceipt = path.join(
  reports,
  "general-studio-identity-chromium.json",
);
await fs.rename(identityReceipt, identityReceipt + ".withheld");
assert.equal(aggregateCli().status, 1, "missing identity receipt must fail");
await assert.rejects(fs.stat(path.join(reports, "ci-aggregate.json")), {
  code: "ENOENT",
});
await fs.rename(identityReceipt + ".withheld", identityReceipt);
const aggregated = aggregateCli();
assert.equal(aggregated.status, 0, aggregated.stderr);
assert.equal(JSON.parse(aggregated.stdout).lanes, 39);
assert.equal(
  JSON.parse(await fs.readFile(path.join(reports, "ci-aggregate.json"), "utf8"))
    .lanes,
  39,
);
const candidateRoot = path.join(directory, "candidate"),
  policy = JSON.parse(await fs.readFile("config/release-policy.json", "utf8")),
  source = await validateSource(root, {}, await productionOptions(root));
for (const f of [
  "firebase.json",
  "firestore.rules",
  "firestore.indexes.json",
  "database.rules.json",
  "storage.rules",
  "functions/package.json",
  "functions/package-lock.json",
  "functions/lib/functions/src/index.js",
  "runner/supervisor.py",
])
  await write(path.join(candidateRoot, f), "fixture");
for (const [name, value] of Object.entries(web))
  await write(path.join(candidateRoot, "hosting", name), value);
await write(
  path.join(candidateRoot, "functions/discovery-shell.json"),
  web["discovery-shell.json"],
);
await write(path.join(candidateRoot, "runtime/release-policy.json"), policy);
await write(path.join(candidateRoot, "runtime/production-contract.json"), {
  configSha256: policy.configDigest,
  sourceContractSha256: sha256(canonical(source)),
  sourceContract: source,
});
const files = await fileInventory(candidateRoot),
  manifest = {
    schemaVersion: 1,
    project: "satsuniccode",
    revision,
    files,
    functions: [
      {
        id: "publicDiscovery",
        region: "us-central1",
        runtime: runtimeContractFor("publicDiscovery"),
        buildServiceAccount: BUILD_SERVICE_ACCOUNT,
      },
    ],
    productionConfigHash: policy.configDigest,
    productionSourceHash: sha256(canonical(source)),
    releasePolicyHash: sha256(canonical(policy)),
    runnerSourceHash: sha256(
      canonical(files.filter((f) => f.path.startsWith("runner/"))),
    ),
  };
manifest.payloadHash = payloadDigest(manifest);
await write(path.join(candidateRoot, "manifest.json"), manifest);
await fs.rm(path.join(root, "apps/web/dist"), { recursive: true });
await fs.rm(path.join(root, "functions/lib"), { recursive: true });
const reference = {
    runId: 100,
    runAttempt: 2,
    revision,
    payloadHash: manifest.payloadHash,
    candidate: { id: 1, digest: "b".repeat(64) },
    aggregate: { id: 2, digest: "c".repeat(64) },
  },
  metadata = { context, artifacts, build: { id: 3, digest: "a".repeat(64) } };
const accepted = await verifySuccessorBundles(reference, directory, metadata);
assert.equal(
  accepted.status,
  "PRODUCER_BUNDLES_VERIFIED_NOT_DEPLOYMENT_AUTHORITY",
);
assert.equal(accepted.matrixPairs.length, pairs().length);
const receipt = path.join(reports, "general-chromium.json"),
  broken = JSON.parse(await fs.readFile(receipt, "utf8"));
broken.counts.skipped = 1;
await write(receipt, broken);
await assert.rejects(
  verifySuccessorBundles(reference, directory, metadata),
  /INCOMPLETE_LANE_EVIDENCE/,
);
await assert.rejects(fs.stat(path.join(root, "apps/web/dist")), {
  code: "ENOENT",
});
await assert.rejects(fs.stat(path.join(root, "functions/lib")), {
  code: "ENOENT",
});
console.log(
  "SYNTHETIC_COMPLETE_BUNDLE_PASS_AND_SKIPPED_RECEIPT_REJECTED; NOT_E2E_OR_CI_EVIDENCE",
);
