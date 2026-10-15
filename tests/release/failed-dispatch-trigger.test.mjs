// Local crypto and retained metadata only; no provider mutation.
import test from "node:test";
import strict from "node:assert/strict";
import { createRequire } from "node:module";
import { readFile, mkdtemp, mkdir, writeFile, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import os from "node:os";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import {
  createKmsEnvelope,
  keyFingerprint,
} from "../../scripts/release/kms.mjs";
import {
  canonical,
  payloadDigest,
  sha256,
} from "../../scripts/release/core.mjs";
import { loadPolicy } from "../../scripts/release/policy.mjs";
import { RECOVERY_RECORD_SHA256 } from "../../scripts/release/bootstrap-recovery.mjs";
const require = createRequire(import.meta.url);
const helper = require("../../scripts/release/recovery-cli-trigger.cjs");
const adapter = require("../../scripts/release/firebase-build-identity.cjs");
const api = require("firebase-tools/lib/gcp/cloudfunctionsv2.js"),
  planner = require("firebase-tools/lib/deploy/functions/release/planner.js");
const fixture = JSON.parse(
  await readFile(
    new URL("./fixtures/failed-bootstrap-control-plane.json", import.meta.url),
  ),
);
const record = JSON.parse(
  await readFile(
    new URL("../../config/bootstrap-recovery.json", import.meta.url),
  ),
);
const failed = fixture.snapshot.functions.find((f) =>
  f.name.endsWith("/dispatchDsaExecutionV1"),
);
const original = fixture.snapshot.operations.find((o) =>
  o.metadata.target.endsWith("/dispatchDsaExecutionV1"),
).metadata.requestResource;
const keys = generateKeyPairSync("rsa", { modulusLength: 3072 });
const fixed = Date.parse("2026-10-15T15:00:00Z");
async function setup(t) {
  t.mock.timers.enable({ apis: ["Date"], now: fixed });
  const root = await mkdtemp(path.join(os.tmpdir(), "failed-dispatch-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "config"));
  const policy = await loadPolicy();
  policy.provenance.publicKeyPem = keys.publicKey.export({
    type: "spki",
    format: "pem",
  });
  policy.provenance.keyFingerprint = keyFingerprint(
    policy.provenance.publicKeyPem,
  );
  await writeFile(
    path.join(root, "config/release-policy.json"),
    JSON.stringify(policy),
  );
  await writeFile(
    path.join(root, "config/bootstrap-recovery.json"),
    await readFile(
      new URL("../../config/bootstrap-recovery.json", import.meta.url),
    ),
  );
  const binding = {
    schemaVersion: 2,
    phase: "bootstrap-predeploy",
    project: "satsuniccode",
    payloadHash: record.payloadHash,
    issuedAt: new Date(fixed - 1000).toISOString(),
    expiresAt: new Date(fixed + 3600000).toISOString(),
    runner: null,
    maxPaidCalls: 0,
    credentialAccessApproved: false,
    activation: "closed",
    requiredSecrets: [],
    requiredServices: ["cloudfunctions.googleapis.com"],
    databaseUrl: record.databaseUrl,
    storageBucket: record.storageBucket,
    rollbackHostingCompatible: true,
    recovery: policy.bootstrap.recovery,
    bootstrapContinuation: {
      schemaVersion: 1,
      kind: "reconciled-failed-create",
      recordHash: RECOVERY_RECORD_SHA256,
      snapshotDigest: record.snapshotDigest,
      priorRunId: record.priorRunId,
      priorRevision: record.priorRevision,
      payloadHash: record.payloadHash,
      failedFunctionCount: 76,
      invokerMappingHash: record.invokerMappingHash,
      recordExpiresAt: record.expiresAt,
    },
  };
  const file = path.join(root, "runtime-bindings.json");
  const bytes = Buffer.from(JSON.stringify(binding));
  await writeFile(file, bytes);
  const envelope = await createKmsEnvelope(
    bytes,
    "runtime-bindings.json",
    policy,
    {
      isGithubActions: true,
      repository: policy.repository,
      workflow: policy.workflow,
      ref: policy.ref,
      revision: fixture.manifest.revision,
      runId: 1,
      runAttempt: 1,
    },
    async (msg) =>
      sign("sha256", msg, {
        key: keys.privateKey,
        padding: constants.RSA_PKCS1_PADDING,
      }).toString("base64"),
  );
  await writeFile(file + ".signature.json", JSON.stringify(envelope));
  const env = {
    GITHUB_SHA: fixture.manifest.revision,
    RELEASE_DIR: root,
    RELEASE_RUNTIME_BINDINGS_FILE: file,
  };
  const verifyFixtureCandidate = () => structuredClone(fixture.manifest);
  const context = helper.loadRecoveryCliContext(
    root,
    env,
    verifyFixtureCandidate,
  );
  return { root, env, context, verifyFixtureCandidate };
}
test("actual unpatched pinned planner rejects the retained failed shell", () => {
  adapter.validateUpstream();
  adapter.validateRecoveryUpstream();
  strict.throws(
    () =>
      planner.calculateUpdate(
        api.endpointFromFunction(original),
        api.endpointFromFunction(failed),
      ),
    /Changing from an HTTPS/,
  );
});
test("exact verified recovery restores original event without delete or trigger region change", async (t) => {
  const s = await setup(t);
  const restored = helper.restoreFailedDispatchIntent(failed, s.context);
  strict.equal(failed.eventTrigger, undefined);
  strict.equal(restored.eventTrigger.triggerRegion, "asia-southeast1");
  const have = api.endpointFromFunction(restored),
    want = api.endpointFromFunction(original);
  strict.deepEqual(have.eventTrigger, want.eventTrigger);
  const update = planner.calculateUpdate(want, have);
  strict.equal(update.deleteAndRecreate, undefined);
  strict.equal(update.unsafe, false);
  strict.equal(update.endpoint, want);
  const changes = planner.calculateChangesets(
    { [want.id]: want },
    { [have.id]: have },
    () => "same",
    false,
  );
  strict.equal(changes.same.endpointsToCreate.length, 0);
  strict.equal(changes.same.endpointsToDelete.length, 0);
  strict.equal(changes.same.endpointsToUpdate.length, 1);
});
for (const [name, change] of Object.entries({
  ACTIVE: (f) => (f.state = "ACTIVE"),
  foreign: (f) => (f.name = f.name.replace("satsuniccode", "foreign")),
  otherId: (f) => (f.name = f.name.replace("dispatchDsaExecutionV1", "other")),
  source: (f) => (f.buildConfig.source.storageSource.generation = "1"),
  provenance: (f) => delete f.buildConfig.sourceProvenance,
  builder: (f) => (f.buildConfig.serviceAccount = "foreign"),
  build: (f) => (f.buildConfig.build = "foreign"),
  runtime: (f) => (f.buildConfig.runtime = "python312"),
  entryPoint: (f) => (f.buildConfig.entryPoint = "other"),
  serving: (f) => (f.serviceConfig = { uri: "https://example.invalid" }),
  existingEvent: (f) => (f.eventTrigger = original.eventTrigger),
}))
  test("failed dispatch adapter denies " + name, async (t) => {
    const s = await setup(t),
      f = structuredClone(failed);
    change(f);
    strict.throws(() => helper.restoreFailedDispatchIntent(f, s.context));
  });
test("forged context and expired signed recovery are denied", async (t) => {
  const s = await setup(t);
  strict.throws(
    () => helper.restoreFailedDispatchIntent(failed, { ...s.context }),
    /VERIFIED_CONTEXT/,
  );
  t.mock.timers.setTime(Date.parse(record.expiresAt));
  strict.throws(
    () => helper.restoreFailedDispatchIntent(failed, s.context),
    /FRESH/,
  );
});
test("unsigned, altered and mismatched proof paths deny before conversion", async (t) => {
  const s = await setup(t);
  await writeFile(s.env.RELEASE_RUNTIME_BINDINGS_FILE, "{}");
  strict.throws(() =>
    helper.loadRecoveryCliContext(s.root, s.env, s.verifyFixtureCandidate),
  );
  strict.throws(
    () =>
      helper.loadRecoveryCliContext(
        s.root,
        { ...s.env, RELEASE_DIR: "relative" },
        s.verifyFixtureCandidate,
      ),
    /ABSOLUTE/,
  );
});
test("candidate verifier binds actual file bytes and manifest inventory digest", async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), "cli-candidate-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const bytes = "source";
  await writeFile(path.join(root, "source.js"), bytes);
  const m = {
    files: [{ path: "source.js", sha256: sha256(bytes) }],
    functions: [],
    productionConfigHash: "a",
    productionSourceHash: "b",
    backendBaseline: "not-deployed",
    releasePolicyHash: "c",
  };
  m.payloadHash = payloadDigest(m);
  await writeFile(path.join(root, "manifest.json"), JSON.stringify(m));
  strict.equal(helper.verifyCliCandidate(root).payloadHash, m.payloadHash);
  await writeFile(path.join(root, "source.js"), "changed");
  strict.throws(() => helper.verifyCliCandidate(root), /FILE_DRIFT/);
  m.payloadHash = "0".repeat(64);
  await writeFile(path.join(root, "manifest.json"), JSON.stringify(m));
  strict.throws(() => helper.verifyCliCandidate(root), /MANIFEST_INVALID/);
});

test("installed converter and actual full deployment planner produce76 updates and forbid region-driven recreation", async (t) => {
  const s = await setup(t);
  const want = {},
    have = {};
  const rawConvert = api.endpointFromFunction;
  for (const op of fixture.snapshot.operations) {
    const e = rawConvert(op.metadata.requestResource);
    want[e.id] = e;
  }
  adapter.installRecoveryConverter(api, () => s.context);
  for (const f of fixture.snapshot.functions) {
    const e = api.endpointFromFunction(f);
    have[e.id] = e;
  }
  const args = {
    projectId: "satsuniccode",
    codebase: "default",
    wantBackend: { endpoints: { "us-central1": want } },
    haveBackend: { endpoints: { "us-central1": have } },
    deleteAll: false,
  };
  const plan = await planner.createDeploymentPlan(args);
  strict.equal(
    Object.values(plan.regionalChangesets).reduce(
      (n, g) => n + g.endpointsToUpdate.length,
      0,
    ),
    76,
  );
  strict.ok(
    Object.values(plan.regionalChangesets).every(
      (g) =>
        !g.endpointsToCreate.length &&
        !g.endpointsToDelete.length &&
        g.endpointsToUpdate.every((u) => !u.deleteAndRecreate),
    ),
  );
  const changed = structuredClone(args);
  changed.wantBackend.endpoints[
    "us-central1"
  ].dispatchDsaExecutionV1.eventTrigger.region = "us-central1";
  await strict.rejects(
    planner.createDeploymentPlan(changed),
    /DELETE_RECREATE/,
  );
});

test("actual child preload keeps normalized proof and candidate paths when CLI cwd changes", async (t) => {
  const { firebaseDeployEnvironment } =
    await import("../../scripts/release/provider.mjs");
  const root = await mkdtemp(path.join(os.tmpdir(), "cli-cwd-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const env = firebaseDeployEnvironment(
    {
      ...process.env,
      RELEASE_DIR: "relative/candidate",
      RELEASE_ADMISSION_FILE: "relative/admission.json",
      RELEASE_ASSESSMENT_FILE: "relative/assessment.json",
      RELEASE_RUNTIME_BINDINGS_FILE: "relative/runtime-bindings.json",
    },
    process.cwd(),
  );
  const preload = path.resolve("scripts/release/firebase-build-identity.cjs");
  const script = `const path=require('node:path');const {createRequire}=require('node:module');const req=createRequire(${JSON.stringify(path.resolve("package.json"))});const api=req('firebase-tools/lib/gcp/cloudfunctionsv2.js');const input={platform:'gcfv2',project:'satsuniccode',region:'us-central1',id:'ordinary',entryPoint:'ordinary',runtime:'nodejs22',httpsTrigger:{},serviceAccountEmail:'release-runtime@satsuniccode.iam.gserviceaccount.com'};const value=api.functionFromEndpoint(input);console.log(JSON.stringify({paths:['RELEASE_DIR','RELEASE_ADMISSION_FILE','RELEASE_ASSESSMENT_FILE','RELEASE_RUNTIME_BINDINGS_FILE'].every(k=>path.isAbsolute(process.env[k])),builder:value.buildConfig.serviceAccount}));`;
  const output = JSON.parse(
    execFileSync(process.execPath, ["--require", preload, "-e", script], {
      cwd: root,
      env,
      encoding: "utf8",
    }),
  );
  strict.equal(output.paths, true);
  strict.equal(
    output.builder,
    "projects/satsuniccode/serviceAccounts/release-builder@satsuniccode.iam.gserviceaccount.com",
  );
});
