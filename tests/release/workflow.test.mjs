import test from "node:test";
import strict from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { parse } from "yaml";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { GENERAL_LANES } = require("./e2e/general-runtime.cjs");
const { inventory } = require("./e2e/inventory.cjs");
import { keys } from "../../scripts/production-config.mjs";
import { buildManifest, pairs } from "../../scripts/release/e2e-ci.mjs";

const file = await readFile(
  new URL("../../.github/workflows/release.yml", import.meta.url),
  "utf8",
);
const workflow = parse(file);
test("authoritative production guard is absorbed with every Environment input", () => {
  const candidate = workflow.jobs.candidate;
  strict.equal(candidate.environment, "production");
  for (const key of [
    ...keys,
    "PRODUCTION_CONFIG_SHA256",
    "PRODUCTION_SOURCE_CONTRACT_JSON",
  ])
    strict.equal(candidate.env[key], "${{ vars." + key + " }}");
  const commands = candidate.steps
    .filter((step) => step.run)
    .map((step) => step.run);
  strict.ok(commands.includes("node scripts/production-config.mjs check"));
  strict.ok(
    commands.includes("node scripts/production-config.mjs prepare hosting"),
  );
  strict.ok(commands.includes("npm run build -w functions"));
  strict.ok(!commands.includes("npm run build"));
});
test("single flow checks pull requests and pushes; deploy requires protected main push", () => {
  strict.ok("push" in workflow.on && "pull_request" in workflow.on);
  strict.deepEqual(workflow.on.push, { branches: ["main"] });
  strict.equal(workflow.on.pull_request, null);
  strict.ok("workflow_dispatch" in workflow.on);
  strict.deepEqual(workflow.jobs.production.needs, [
    "verify",
    "candidate",
    "policy",
  ]);
  for (const job of [
    "candidate",
    "production",
    "publish",
    "bootstrap-qualification",
  ])
    strict.match(workflow.jobs[job].if, /github.ref == 'refs\/heads\/main'/);
  strict.equal(workflow.jobs.production.environment, "production");
  strict.equal(
    workflow.jobs.production.concurrency["cancel-in-progress"],
    false,
  );
});
test("verify compiles backend once before contracts and seals both build outputs", () => {
  const steps = workflow.jobs.verify.steps;
  const commands = steps.flatMap(
    (step) => step.run?.split("\n").filter(Boolean) ?? [],
  );
  const backend = commands.indexOf("npm run build -w functions");
  const runtimeSeal = commands.indexOf(
    "node scripts/feedcode-vercel-runtime-seal.cjs functions/lib",
  );
  const contracts = commands.indexOf("node --test tests/release/*.test.mjs");
  const web = commands.indexOf("npm run build -w apps/web");
  const artifactSeal = commands.findIndex((line) =>
    line.includes("e2e-ci.mjs seal-build"),
  );
  strict.ok(backend >= 0 && backend < runtimeSeal && runtimeSeal < contracts);
  strict.ok(contracts < web && web < artifactSeal);
  strict.deepEqual(
    commands.filter((line) => line.startsWith("npm run build")),
    ["npm run build -w functions", "npm run build -w apps/web"],
  );
  const manifest = buildManifest(
    {}, {}, {}, { node: "v22.22.2", npm: "11.12.1" },
  );
  strict.deepEqual(
    manifest.commands,
    commands.filter((line) =>
      line.startsWith("npm run build") ||
      line.includes("feedcode-vercel-runtime-seal.cjs"),
    ),
  );
});
test("Java setup covers emulator pairs while browser-only pairs keep all engines", () => {
  const java = workflow.jobs.e2e.steps.filter((step) =>
    step.uses?.startsWith("actions/setup-java@"),
  );
  strict.equal(java.length, 1);
  strict.ok(java[0].if.startsWith("startsWith(matrix.lane, 'general') || "));
  const match = java[0].if.match(/contains\(fromJSON\('([^']+)'\), matrix\.lane\)$/);
  strict.ok(match);
  const lanes = JSON.parse(match[1]);
  strict.deepEqual(lanes, [
    "published-sdk", "real-app", "studio-publishing", "projects-data",
  ]);
  const needsJava = ({ lane }) => lane.startsWith("general") || lanes.includes(lane);
  const expectedEmulatorLanes = [...GENERAL_LANES, ...lanes].sort();
  const expectedEmulatorPairs = expectedEmulatorLanes.flatMap(lane =>
    inventory.lanes[lane].browsers.map(browser => ({lane, browser})),
  );
  const key = ({lane, browser}) => `${lane}/${browser}`;
  const emulatorPairs = pairs().filter(needsJava), browserPairs = pairs().filter(pair => !needsJava(pair));
  strict.deepEqual(emulatorPairs.map(key).sort(), expectedEmulatorPairs.map(key).sort());
  strict.deepEqual([...new Set(emulatorPairs.map(pair => pair.lane))].sort(), expectedEmulatorLanes);
  const declaredPairs = Object.entries(inventory.lanes).flatMap(([lane, value]) => value.browsers.map(browser => ({lane, browser})));
  strict.deepEqual([...emulatorPairs, ...browserPairs].map(key).sort(), declaredPairs.map(key).sort());
  strict.equal(new Set([...emulatorPairs, ...browserPairs].map(key)).size, declaredPairs.length);
  strict.deepEqual(browserPairs.map(key).sort(), declaredPairs.filter(pair => !expectedEmulatorLanes.includes(pair.lane)).map(key).sort());
  const rulesJava = workflow.jobs.verify.steps.find((step) =>
    step.uses?.startsWith("actions/setup-java@"),
  );
  strict.ok(rulesJava);
  strict.equal(rulesJava.if, undefined);
});
test("actions use immutable SHA pins and checkout cannot leave write credentials", async () => {
  const local = parse(await readFile(new URL("../../.github/actions/successor-step/action.yml", import.meta.url), "utf8"));
  for (const step of local.runs.steps)
    if (step.uses) strict.match(step.uses, /^[\w/-]+@[a-f0-9]{40}$/);
  for (const job of Object.values(workflow.jobs))
    for (const step of job.steps) {
      if (step.uses && step.uses !== "./.github/actions/successor-step")
        strict.match(step.uses, /^[\w/-]+@[a-f0-9]{40}$/);
      if (step.uses?.startsWith("actions/checkout@"))
        strict.equal(step.with["persist-credentials"], false);
    }
});
test("only production has cloud federation; only publisher has contents write", () => {
  strict.deepEqual(workflow.permissions, { contents: "read" });
  strict.equal(workflow.jobs.production.permissions["id-token"], "write");
  strict.equal(workflow.jobs.production.permissions.contents, "read");
  strict.equal(workflow.jobs.publish.permissions.contents, "write");
  strict.ok(
    !workflow.jobs.verify.permissions && !workflow.jobs.candidate.permissions,
  );
  strict.equal(workflow.jobs.production.env.RELEASE_READINESS_JSON, undefined);
});
test("production consumes exact artifact ID; no build or tests bypass in deploy job", () => {
  const job = workflow.jobs.production;
  const download = job.steps.find((step) =>
    step.uses?.startsWith("actions/download-artifact@"),
  );
  strict.match(
    download.with["artifact-ids"],
    /needs.candidate.outputs.artifact-id/,
  );
  const runs = job.steps
    .filter((step) => step.run)
    .map((step) => step.run)
    .join("\n");
  strict.doesNotMatch(
    runs,
    /npm run build|--force|continue-on-error|\|\| true/,
  );
  strict.ok(
    job.steps.find((step) => step.run === "node scripts/release-gate.mjs"),
  );
  strict.ok(
    job.steps.find(
      (step) =>
        step.run === "node scripts/release/recover.mjs" &&
        step.if.includes("steps.smoke.outcome"),
    ),
  );
});
test("publication depends on successful verified deployment, evidence survives failure", () => {
  strict.deepEqual(workflow.jobs.publish.needs, [
    "candidate",
    "production",
    "policy",
  ]);
  const upload = workflow.jobs.production.steps.find(
    (step) => step.name === "Preserve sanitized release journal",
  );
  strict.equal(upload.if, "always()");
  strict.equal(upload.with.path, "${{ env.RELEASE_EVIDENCE_DIR }}");
});

test("verify uploads only its sealed build, never historical browser reports", () => {
  const uploads = workflow.jobs.verify.steps.filter((step) =>
    step.uses?.startsWith("actions/upload-artifact@"),
  );
  strict.deepEqual(uploads.map((step) => step.id), ["e2e-build"]);
  strict.equal(uploads[0].with["if-no-files-found"], "error");
  strict.doesNotMatch(uploads[0].with.path, /docs\/evidence|test-results|playwright-report/);
  for (const name of ["e2e", "e2e-aggregate", "production"]) {
    strict.ok(workflow.jobs[name].steps.some((step) =>
      step.uses?.startsWith("actions/upload-artifact@") && step.if === "always()",
    ));
  }
});

test("prepare lifecycle skips all cloud and publication jobs", () => {
  strict.match(
    workflow.jobs.production.if,
    /needs.policy.outputs.mode == 'automatic'/,
  );
  strict.match(
    workflow.jobs.publish.if,
    /needs.policy.outputs.mode == 'automatic'/,
  );
  strict.ok(workflow.jobs.candidate.needs.includes("policy"));
  strict.doesNotMatch(file, /RELEASE_READINESS_JSON/);
});

test("verify and candidate bootstrap the pinned npm without replacing the active tree", () => {
  for (const name of ["verify", "candidate"]) {
    const step = workflow.jobs[name].steps.find(
      (value) =>
        value.name === "Install pinned npm in an isolated runner prefix",
    );
    strict.ok(step);
    strict.equal(step.shell, "bash");
    strict.match(step.run, /mktemp -d/);
    strict.match(
      step.run,
      /npm install --global --prefix "\$npm_prefix" npm@11\.12\.1/,
    );
    strict.match(step.run, /GITHUB_PATH/);
    strict.match(step.run, /v22\.22\.2/);
    strict.match(step.run, /bin\/npm" --version/);
  }
  strict.doesNotMatch(file, /run: npm install --global npm@/);
});

test("all required E2E pairs consume current-run exact builds and gate candidate", () => {
  const verify = workflow.jobs.verify,
    e2e = workflow.jobs.e2e,
    aggregate = workflow.jobs["e2e-aggregate"];
  strict.ok(workflow.jobs.candidate.needs.includes("e2e-aggregate"));
  strict.deepEqual(e2e.needs, ["verify", "policy"]);
  strict.equal(e2e.strategy["fail-fast"], false);
  strict.equal(e2e.strategy["max-parallel"], 4);
  strict.match(
    e2e.strategy.matrix,
    /fromJSON\(needs.verify.outputs.e2e-matrix\)/,
  );
  strict.match(aggregate.if, /always\(\).*needs.verify.result == 'success'/);
  strict.match(aggregate.if, /^always\(\) && !cancelled\(\)/);
  strict.doesNotMatch(aggregate.if, /needs\.e2e\.result\s*==\s*'success'/);
  strict.deepEqual(aggregate.needs, ["verify", "e2e", "policy"]);
  strict.equal(aggregate.permissions.actions, "read");
  for (const job of [e2e, aggregate]) {
    strict.equal(
      job.env.E2E_BUILD_ARTIFACT_ID,
      "${{ needs.verify.outputs.e2e-build-id }}",
    );
    strict.equal(
      job.env.E2E_BUILD_ARTIFACT_DIGEST,
      "${{ needs.verify.outputs.e2e-build-digest }}",
    );
    strict.equal(
      job.env.E2E_BUILD_MANIFEST_SHA256,
      "${{ needs.verify.outputs.e2e-manifest-sha256 }}",
    );
    strict.ok(
      job.steps.some(
        (s) =>
          s.with?.["artifact-ids"] ===
          "${{ needs.verify.outputs.e2e-build-id }}",
      ),
    );
    strict.ok(!job["continue-on-error"]);
  }
  strict.equal(aggregate.env.E2E_MATRIX_RESULT, "${{ needs.e2e.result }}");
  strict.ok(
    aggregate.steps.some(
      (s) =>
        s.run === "node scripts/release/e2e-ci.mjs aggregate .e2e-ci/reports",
    ),
  );
  strict.ok(
    verify.steps.some(
      (s) =>
        s.id === "e2e-build" &&
        s.with.path.includes("apps/web/dist") &&
        s.with.path.includes("functions/lib") &&
        s.with["if-no-files-found"] === "error",
    ),
  );
  strict.ok(
    e2e.steps.some(
      (s) => s.if === "always()" && s.with?.["if-no-files-found"] === "error",
    ),
  );
  strict.doesNotMatch(
    verify.steps.map((s) => s.run || "").join("\n"),
    /npm run test:e2e/,
  );
});

test("build artifact IDs extract into the validated checkout and early attempts survive failure", () => {
  for (const name of ["e2e", "e2e-aggregate"]) {
    const job = workflow.jobs[name];
    const download = job.steps.find(
      (s) =>
        s.with?.["artifact-ids"] === "${{ needs.verify.outputs.e2e-build-id }}",
    );
    strict.equal(download.with["merge-multiple"], true);
    strict.equal(download.with.path, ".");
  }
  const steps = workflow.jobs.e2e.steps;
  const begin = steps.findIndex((s) => s.run?.includes("e2e-ci.mjs begin"));
  const download = steps.findIndex(
    (s) =>
      s.with?.["artifact-ids"] === "${{ needs.verify.outputs.e2e-build-id }}",
  );
  strict.ok(begin >= 0 && begin < download);
});


test("temporary deferral cannot bypass retained quality and signed bootstrap deployment gates", () => {
  const candidate = workflow.jobs.candidate;
  strict.match(candidate.if, /always\(\) && !cancelled\(\)/);
  strict.match(candidate.if, /needs.verify.result == 'success' && needs.policy.result == 'success'/);
  strict.match(candidate.if, /needs.e2e-aggregate.result == 'success' \|\| \(github.event_name == 'workflow_dispatch' && needs.policy.outputs.e2e-deferred == 'true'\)/);
  strict.equal(workflow.on.workflow_dispatch.inputs.defer_e2e.default, false);
  const step = workflow.jobs.policy.steps.find(s => s.id === 'deferral');
  strict.equal(step.run, 'node scripts/release/e2e-deferral.mjs');
  strict.equal(step.env.RELEASE_E2E_DEFERRAL_REVISION, '${{ vars.RELEASE_E2E_DEFERRAL_REVISION }}');
  for (const name of ['e2e', 'e2e-aggregate']) strict.match(workflow.jobs[name].if, /needs.policy.outputs.e2e-deferred != 'true'/);
  strict.doesNotMatch(workflow.jobs.production.if, /e2e-deferred|defer_e2e/);
  strict.ok(workflow.jobs.production.steps.some(s => s.run?.includes('node scripts/release/run.mjs')));
});


test("candidate diagnostics survive failure without publishing an incomplete candidate", () => {
  const steps = workflow.jobs.candidate.steps;
  const report = steps.find((s) => s.name === "Preserve qualification blocker report");
  strict.equal(report.if, "always()");
  strict.equal(report.with.path, "${{ env.RELEASE_EVIDENCE_DIR }}");
  strict.equal(report.with["if-no-files-found"], "ignore");
  const candidate = steps.find((s) => s.id === "upload");
  strict.equal(candidate.if, undefined);
  strict.equal(candidate.with["if-no-files-found"], "error");
  strict.ok(steps.indexOf(report) < steps.indexOf(candidate));
});
