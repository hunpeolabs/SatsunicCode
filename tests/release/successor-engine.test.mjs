import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import { canonical, sha256 } from "../../scripts/release/core.mjs";
import { keyFingerprint } from "../../scripts/release/kms.mjs";
import { signSuccessorIntent } from "../../scripts/release/successor-lifecycle.mjs";
import { checkpointName } from "../../scripts/release/successor-checkpoint.mjs";
import {
  initialSuccessorEngine,
  armSuccessorStep,
  dispatchSuccessorStep,
  verifySuccessorStep,
  sealSuccessorStep,
  startSuccessorRollback,
} from "../../scripts/release/successor-engine.mjs";
const digest = (v) => sha256(canonical(v)),
  H = "a".repeat(64),
  revision = "b".repeat(40),
  now = Date.parse("2026-10-17T12:00:00Z");
const key = generateKeyPairSync("rsa", { modulusLength: 3072 }),
  pem = key.publicKey.export({ type: "spki", format: "pem" });
const policy = {
  mode: "bootstrap",
  project: "satsuniccode",
  repository: "phamhungptithcm/SatsunicCode",
  workflow: ".github/workflows/release.yml",
  ref: "refs/heads/main",
  provenance: {
    adapter: "kms",
    configured: true,
    algorithm: "RSA_SIGN_PKCS1_3072_SHA256",
    keyVersion:
      "projects/satsuniccode/locations/asia-southeast1/keyRings/production-release/cryptoKeys/readiness/cryptoKeyVersions/1",
    publicKeyPem: pem,
    keyFingerprint: keyFingerprint(pem),
  },
};
const context = {
  isGithubActions: true,
  repository: policy.repository,
  workflow: policy.workflow,
  ref: policy.ref,
  revision,
  runId: 20,
  runAttempt: 1,
};
const signer = async (b) =>
  sign("sha256", b, {
    key: key.privateKey,
    padding: constants.RSA_PKCS1_PADDING,
  }).toString("base64");
const env = {
  GITHUB_ACTIONS: "true",
  GITHUB_REPOSITORY: policy.repository,
  GITHUB_REPOSITORY_ID: "1403508327",
  GITHUB_REF: policy.ref,
  GITHUB_WORKFLOW_REF: `${policy.repository}/${policy.workflow}@refs/heads/main`,
  GITHUB_EVENT_NAME: "workflow_dispatch",
  RELEASE_STAGE: "release-reviewed-successor",
  GITHUB_SHA: revision,
  GITHUB_RUN_ID: "20",
  GITHUB_RUN_ATTEMPT: "1",
};
async function fixture(t) {
  const directory = await fs.mkdtemp(
    path.join(os.tmpdir(), "successor-engine-"),
  );
  await fs.chmod(directory, 0o700);
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const intent = {
    schemaVersion: 1,
    project: "satsuniccode",
    kind: "reviewed-successor-intent-v1",
    scope: "hosting-publicDiscovery-only",
    targets: ["hosting", "functions:publicDiscovery"],
    admissionHash: H,
    baselineHash: H,
    partitionHash: H,
    retentionHash: H,
    authorityHash: H,
    payloadHash: H,
    revision,
    executionRunId: 20,
    executionRunAttempt: 1,
    previousHosting: "sites/satsuniccode/versions/old123",
    issuedAt: new Date(now - 2000).toISOString(),
    expiresAt: new Date(now + 60000).toISOString(),
  };
  const envelope = await signSuccessorIntent(
      intent,
      intent,
      policy,
      context,
      signer,
      now,
    ),
    bindings = { intent, expected: structuredClone(intent), envelope, policy };
  const logical = [
    {
      state: "PREPARED",
      sequence: 0,
      previousHash: null,
      intentHash: digest(intent),
      recordedAt: intent.issuedAt,
    },
  ];
  const artifacts = new Map(),
    archives = new Map();
  let mutations = 0,
    clock = now,
    preflights = 0;
  const request = {
    url: "https://firebasehosting.googleapis.com/v1beta1/sites/satsuniccode/versions",
    method: "POST",
    body: { config: {} },
    authenticated: true,
    contentType: "application/json",
  };
  const run = {
    id: 20,
    run_attempt: 1,
    head_sha: revision,
    head_branch: "main",
    event: "workflow_dispatch",
    path: policy.workflow,
    repository: { id: 1403508327, private: true, full_name: policy.repository },
    status: "in_progress",
  };
  const reader = {
    json: async (endpoint) =>
      endpoint.startsWith("/actions/artifacts/")
        ? structuredClone(artifacts.get(Number(endpoint.split("/").at(-1))))
        : structuredClone(run),
    archive: async (id) => archives.get(id),
  };
  const ports = {
    reader,
    clock: () => clock,
    env,
    claimDirectory: directory,
    verifyPrepared: async () => {
      preflights++;
    },
    nextOperation: async (state) =>
      state.index >= 4
        ? null
        : { phase: "forward", target: "hosting", selector: null, request },
    beforeArm: async () => {},
    logicalJournal: async () => structuredClone(logical),
    materializeRequest: async (state) => state.operation.request,
    verifyBeforeDispatch: async () => {},
    http: async () => {
      mutations++;
      return { name: `sites/satsuniccode/versions/created${mutations}` };
    },
    recordResponse: async () => {},
    responseReferences: async (_s, r) => ({
      operationId: null,
      resourceId: r.name,
    }),
    verifyReturned: async (state) => ({
      name: state.response.name,
      configHash: H,
    }),
    afterSeal: async () => {},
    verifyRollbackReady: async () => {},
  };
  const publish = (state) => {
    const snapshot = state.snapshot,
      contents = {
        "checkpoint.json": canonical(snapshot) + "\n",
        "intent.json": canonical(intent) + "\n",
        "intent.signature.json": canonical(envelope) + "\n",
      };
    const zip = execFileSync(
      "python3",
      [
        "-c",
        "import io,zipfile,json,sys; b=io.BytesIO(); z=zipfile.ZipFile(b,'w'); [z.writestr(k,v) for k,v in json.load(sys.stdin).items()]; z.close(); sys.stdout.buffer.write(b.getvalue())",
      ],
      { input: JSON.stringify(contents) },
    );
    const id = 100 + artifacts.size,
      archiveDigest = `sha256:${sha256(zip)}`;
    artifacts.set(id, {
      id,
      name: checkpointName(snapshot),
      digest: archiveDigest,
      expired: false,
      size_in_bytes: zip.length,
      workflow_run: {
        id: 20,
        head_sha: revision,
        head_branch: "main",
        repository_id: 1403508327,
      },
      created_at: new Date(clock).toISOString(),
      expires_at: new Date(clock + 86400000).toISOString(),
    });
    archives.set(id, zip);
    return { artifactId: id, archiveDigest };
  };
  const plan = {
    status: "WITHIN_CAP",
    checkpoints: 32,
    rollbackRequests: 2,
    failureReserve: 3,
  };
  return {
    bindings,
    ports,
    state: initialSuccessorEngine(bindings, plan),
    publish,
    artifacts,
    archives,
    mutations: () => mutations,
    preflights: () => preflights,
    setClock: (value) => (clock = value),
  };
}
test("split engine requires three independently confirmed checkpoints before each next request", async (t) => {
  const f = await fixture(t);
  for (let i = 0; i < 4; i++) {
    const armed = await armSuccessorStep(f.state, f.bindings, f.ports);
    assert.equal(armed.state.phase, "ARMED");
    await dispatchSuccessorStep(
      f.state,
      f.publish(f.state),
      f.bindings,
      f.ports,
    );
    assert.equal(f.state.phase, "RETURNED");
    await verifySuccessorStep(f.state, f.publish(f.state), f.bindings, f.ports);
    assert.equal(f.state.phase, "VERIFIED");
    await sealSuccessorStep(f.state, f.publish(f.state), f.bindings, f.ports);
    assert.equal(f.state.phase, "IDLE");
  }
  await armSuccessorStep(f.state, f.bindings, f.ports);
  assert.equal(f.state.complete, true);
  assert.equal(f.mutations(), 4);
  assert.equal(f.state.references.length, 12);
  assert.equal(f.state.snapshot.logicalJournal[0].state, "PREPARED");
  await assert.rejects(
    startSuccessorRollback(f.state, f.bindings, f.ports),
    /UNRESOLVED/,
  );
});
test("failed armed upload/confirmation yields zero calls and cannot advance", async (t) => {
  const f = await fixture(t);
  await armSuccessorStep(f.state, f.bindings, f.ports);
  await assert.rejects(
    dispatchSuccessorStep(
      f.state,
      { artifactId: 999, archiveDigest: `sha256:${H}` },
      f.bindings,
      f.ports,
    ),
  );
  assert.equal(f.mutations(), 0);
  await assert.rejects(
    armSuccessorStep(f.state, f.bindings, f.ports),
    /NOT_IDLE/,
  );
});
test("response loss preserves armed remote evidence and prevents second invocation", async (t) => {
  const f = await fixture(t);
  await armSuccessorStep(f.state, f.bindings, f.ports);
  const reference = f.publish(f.state),
    original = f.ports.http;
  f.ports.http = async (...args) => {
    await original(...args);
    throw Error("lost ACK");
  };
  await assert.rejects(
    dispatchSuccessorStep(f.state, reference, f.bindings, f.ports),
    /MAY_HAVE_EXECUTED/,
  );
  await assert.rejects(
    dispatchSuccessorStep(f.state, reference, f.bindings, f.ports),
    /REUSED/,
  );
  assert.equal(f.mutations(), 1);
  assert.equal(f.state.phase, "ARMED");
});
test("missing returned or verified upload stops before any subsequent request", async (t) => {
  for (const phase of ["RETURNED", "VERIFIED"]) {
    const f = await fixture(t);
    await armSuccessorStep(f.state, f.bindings, f.ports);
    await dispatchSuccessorStep(
      f.state,
      f.publish(f.state),
      f.bindings,
      f.ports,
    );
    if (phase === "VERIFIED")
      await verifySuccessorStep(
        f.state,
        f.publish(f.state),
        f.bindings,
        f.ports,
      );
    const missing = { artifactId: 999, archiveDigest: `sha256:${H}` };
    await assert.rejects(
      phase === "RETURNED"
        ? verifySuccessorStep(f.state, missing, f.bindings, f.ports)
        : sealSuccessorStep(f.state, missing, f.bindings, f.ports),
    );
    await assert.rejects(armSuccessorStep(f.state, f.bindings, f.ports));
    assert.equal(f.mutations(), 1);
  }
});
test("source/baseline drift, invalid capacity and expired authority stop before request", async (t) => {
  const f = await fixture(t);
  assert.throws(
    () =>
      initialSuccessorEngine(f.bindings, {
        status: "BLOCKED_CHECKPOINT_CAP",
        checkpoints: 38,
        rollbackRequests: 4,
        failureReserve: 3,
      }),
    /CAPACITY/,
  );
  f.ports.verifyPrepared = async () => {
    throw Error("prepared source drift");
  };
  await assert.rejects(armSuccessorStep(f.state, f.bindings, f.ports), /drift/);
  assert.equal(f.mutations(), 0);
  const g = await fixture(t);
  await armSuccessorStep(g.state, g.bindings, g.ports);
  const reference = g.publish(g.state);
  g.setClock(now + 70000);
  await assert.rejects(
    dispatchSuccessorStep(g.state, reference, g.bindings, g.ports),
    /EXPIRED/,
  );
  assert.equal(g.mutations(), 0);
});
test("private response substitution cannot be re-labelled verified", async (t) => {
  const f = await fixture(t);
  await armSuccessorStep(f.state, f.bindings, f.ports);
  await dispatchSuccessorStep(f.state, f.publish(f.state), f.bindings, f.ports);
  const reference = f.publish(f.state);
  f.state.response = { name: "sites/satsuniccode/versions/substitute" };
  await assert.rejects(
    verifySuccessorStep(f.state, reference, f.bindings, f.ports),
    /RESPONSE_DRIFT/,
  );
  assert.equal(f.mutations(), 1);
});
