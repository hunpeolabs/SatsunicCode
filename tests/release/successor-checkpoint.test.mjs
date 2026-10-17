// Synthetic Actions artifacts and provider ports; no upload or external call.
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
import {
  checkpointRequestHash,
  nextCheckpoint,
  checkpointName,
  checkpointCapacity,
  validateCheckpoint,
  stageCheckpoint,
  confirmCheckpoint,
  dispatchCheckpoint,
  dispatchCheckpointUploadGroup,
  recoverCheckpoints,
} from "../../scripts/release/successor-checkpoint.mjs";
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
const zipFiles = (files) =>
  execFileSync(
    "python3",
    [
      "-c",
      "import io,zipfile,sys,json; b=io.BytesIO(); z=zipfile.ZipFile(b,'w'); [(z.writestr(k,v)) for k,v in json.load(sys.stdin).items()]; z.close(); sys.stdout.buffer.write(b.getvalue())",
    ],
    { input: JSON.stringify(files), maxBuffer: 4 * 1024 * 1024 },
  );
async function fixture(t, count = 1) {
  const directory = await fs.mkdtemp(
    path.join(os.tmpdir(), "successor-wal-test-"),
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
  const logicalJournal = [
    {
      state: "PREPARED",
      sequence: 0,
      previousHash: null,
      intentHash: digest(intent),
      recordedAt: intent.issuedAt,
    },
  ];
  const request = {
    url: "https://firebasehosting.googleapis.com/v1beta1/sites/satsuniccode/versions",
    method: "POST",
    body: { config: {} },
    authenticated: true,
    contentType: "application/json",
  };
  const snapshots = [],
    metadata = new Map(),
    archives = new Map();
  let previous = null;
  const store = (snapshot, id) => {
    const zip = zipFiles({
        "checkpoint.json": canonical(snapshot) + "\n",
        "intent.json": canonical(intent) + "\n",
        "intent.signature.json": canonical(envelope) + "\n",
      }),
      archiveDigest = `sha256:${sha256(zip)}`;
    const m = {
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
      created_at: new Date(now - 500).toISOString(),
      expires_at: new Date(now + 86400000).toISOString(),
    };
    metadata.set(id, m);
    archives.set(id, zip);
    return { snapshot, artifactId: id, archiveDigest };
  };
  for (let i = 0; i < count; i++) {
    const state = ["ARMED", "RETURNED", "VERIFIED"][i % 3];
    previous = nextCheckpoint(
      previous,
      intent,
      {
        phase: "forward",
        target: "hosting",
        state,
        requestHash: checkpointRequestHash(request),
        selector: null,
        operationId: null,
        resourceId:
          state === "ARMED" ? null : "sites/satsuniccode/versions/new123",
        responseHash: state === "ARMED" ? null : H,
        logicalJournalHash: digest(logicalJournal),
        recordedAt: new Date(now - 1000 + i).toISOString(),
      },
      logicalJournal,
    );
    snapshots.push(store(previous, 100 + i));
  }
  const run = {
    id: 20,
    run_attempt: 1,
    head_sha: revision,
    head_branch: "main",
    event: "workflow_dispatch",
    path: ".github/workflows/release.yml",
    repository: { id: 1403508327, private: true, full_name: policy.repository },
    status: "in_progress",
  };
  const reader = {
    json: async (endpoint) => {
      if (endpoint.includes("/artifacts?"))
        return {
          total_count: metadata.size,
          artifacts: [...metadata.values()],
        };
      if (endpoint.startsWith("/actions/artifacts/"))
        return structuredClone(
          metadata.get(Number(endpoint.split("/").at(-1))),
        );
      return structuredClone(run);
    },
    archive: async (id, limit) => {
      assert.equal(limit, 2 * 1024 * 1024);
      return archives.get(id);
    },
  };
  const f = {
    directory,
    bindings,
    request,
    snapshots,
    metadata,
    archives,
    run,
    reader,
    store,
    now,
    env,
  };
  f.confirm = () =>
    confirmCheckpoint({ ...snapshots.at(-1), bindings, reader, now });
  f.dispatch = async (handle, extra = {}) =>
    dispatchCheckpoint({
      handle,
      bindings,
      request,
      http: async () => ({ name: "sites/satsuniccode/versions/new123" }),
      verifyBaseline: async () => {},
      claimDirectory: directory,
      env,
      clock: () => now,
      ...extra,
    });
  return f;
}
test("current-run artifact confirms exact private archive before one dispatch", async (t) => {
  const f = await fixture(t);
  let calls = 0;
  const staged = await stageCheckpoint(
    path.join(f.directory, "staged"),
    f.snapshots[0].snapshot,
    f.bindings,
    now,
  );
  assert.equal(staged.name, checkpointName(f.snapshots[0].snapshot));
  assert.equal(staged.overwrite, false);
  for (const file of Object.keys(staged.files))
    assert.equal(
      (await fs.stat(path.join(f.directory, "staged", file))).mode & 0o077,
      0,
    );
  const handle = await f.confirm();
  await f.dispatch(handle, {
    http: async () => {
      calls++;
      return { name: "sites/satsuniccode/versions/new123" };
    },
  });
  await assert.rejects(f.dispatch(handle));
  assert.equal(calls, 1);
  const second = await f.confirm();
  await assert.rejects(f.dispatch(second), /EEXIST/);
});
for (const [name, change] of Object.entries({
  wrongId: (m) => (m.id = 999),
  wrongName: (m) => (m.name += "-replacement"),
  digest: (m) => (m.digest = `sha256:${H}`),
  expired: (m) => (m.expired = true),
  expiry: (m) => (m.expires_at = new Date(now - 1).toISOString()),
  beforeCheckpoint: (m) => (m.created_at = new Date(now - 3000).toISOString()),
  future: (m) => (m.created_at = new Date(now + 1).toISOString()),
  size: (m) => (m.size_in_bytes = 3 * 1024 * 1024),
  run: (m) => (m.workflow_run.id = 21),
  revision: (m) => (m.workflow_run.head_sha = "c".repeat(40)),
  repository: (m) => (m.workflow_run.repository_id = 1),
}))
  test(`metadata ${name} prevents admission`, async (t) => {
    const f = await fixture(t);
    change(f.metadata.get(100));
    await assert.rejects(f.confirm());
  });
for (const [name, change] of Object.entries({
  attempt: (r) => (r.run_attempt = 2),
  run: (r) => (r.id = 21),
  branch: (r) => (r.head_branch = "test"),
  revision: (r) => (r.head_sha = "c".repeat(40)),
  workflow: (r) => (r.path = ".github/workflows/other.yml"),
  event: (r) => (r.event = "pull_request"),
  publicRepository: (r) => (r.repository.private = false),
  notCurrent: (r) => (r.status = "completed"),
}))
  test(`producer ${name} prevents dispatch`, async (t) => {
    const f = await fixture(t);
    change(f.run);
    await assert.rejects(f.confirm());
  });
test("missing metadata, download, replaced archive, unsafe member and excess files fail closed", async (t) => {
  for (const kind of [
    "metadata",
    "download",
    "changed",
    "unsafe",
    "extra",
    "too-large",
  ]) {
    const f = await fixture(t);
    if (kind === "metadata")
      f.reader.json = async () => {
        throw Error("no read permission");
      };
    if (kind === "download")
      f.reader.archive = async () => {
        throw Error("deleted artifact");
      };
    if (kind === "changed") f.archives.set(100, Buffer.from("changed"));
    if (["unsafe", "extra", "too-large"].includes(kind)) {
      const zip = zipFiles({
        [kind === "unsafe"
          ? "../outside"
          : kind === "extra"
            ? "extra.json"
            : "huge"]:
          kind === "too-large" ? "x".repeat(3 * 1024 * 1024) : "fixture",
      });
      f.archives.set(100, zip);
      f.metadata.get(100).digest =
        f.snapshots[0].archiveDigest = `sha256:${sha256(zip)}`;
      f.metadata.get(100).size_in_bytes = zip.length;
    }
    await assert.rejects(f.confirm());
  }
});
test("new attempt, stale confirmation, changed request and baseline failure yield zero calls", async (t) => {
  for (const kind of [
    "attempt",
    "run",
    "stale",
    "request",
    "baseline",
    "expiry",
  ]) {
    const f = await fixture(t),
      handle = await f.confirm();
    let calls = 0;
    const extra = {
      http: async () => {
        calls++;
        return {};
      },
    };
    if (kind === "attempt") extra.env = { ...env, GITHUB_RUN_ATTEMPT: "2" };
    if (kind === "run") extra.env = { ...env, GITHUB_RUN_ID: "21" };
    if (kind === "stale") extra.clock = () => now + 60001;
    if (kind === "request")
      extra.request = { ...f.request, body: { config: { changed: true } } };
    if (kind === "baseline")
      extra.verifyBaseline = async () => {
        throw Error("drift");
      };
    if (kind === "expiry") {
      let current = now;
      extra.clock = () => current;
      extra.verifyBaseline = async () => {
        current += 70000;
      };
    }
    await assert.rejects(f.dispatch(handle, extra));
    assert.equal(calls, 0);
  }
});
test("lost response is MAY_HAVE_EXECUTED and duplicate/concurrent callbacks never redispatch", async (t) => {
  const f = await fixture(t),
    a = await f.confirm(),
    b = await f.confirm();
  let calls = 0;
  const extra = {
    http: async () => {
      calls++;
      throw Error("provider may have accepted");
    },
  };
  const results = await Promise.allSettled([
    f.dispatch(a, extra),
    f.dispatch(b, extra),
  ]);
  assert.equal(calls, 1);
  assert.ok(results.every((r) => r.status === "rejected"));
  assert.ok(
    results.some(
      (r) => r.reason.message === "SUCCESSOR_CHECKPOINT_MAY_HAVE_EXECUTED",
    ),
  );
  await assert.rejects(f.dispatch(a, extra));
  assert.equal(calls, 1);
});
test("recovery is read-only at armed, returned and verified crash boundaries even after expiry", async (t) => {
  for (const count of [1, 2, 3]) {
    const f = await fixture(t, count);
    f.run.status = "completed";
    const result = await recoverCheckpoints({
      snapshots: f.snapshots,
      bindings: f.bindings,
      reader: f.reader,
      now: now + 70000,
    });
    assert.equal(result.mutation, "NOT_RUN");
    assert.equal(result.acceptance, "NOT_VERIFIED");
    assert.equal(
      result.state,
      [
        "MAY_HAVE_EXECUTED",
        "READONLY_OBSERVATION_REQUIRED",
        "VERIFIED_CHECKPOINT_NO_WRITE_AUTHORITY",
      ][count - 1],
    );
    const handle = await confirmCheckpoint({
      ...f.snapshots.at(-1),
      bindings: f.bindings,
      reader: f.reader,
      now: now + 70000,
      current: false,
    });
    await assert.rejects(f.dispatch(handle));
  }
});
for (const [name, change] of Object.entries({
  missing: (f) => f.metadata.delete(100),
  duplicateName: (f) =>
    f.metadata.set(999, { ...f.metadata.get(100), id: 999 }),
  omittedTail: (f) => f.snapshots.pop(),
  gap: (f) => f.snapshots.splice(1, 1),
  replaced: (f) => (f.metadata.get(101).digest = `sha256:${H}`),
  expired: (f) => (f.metadata.get(100).expired = true),
  fork: (f) =>
    (f.snapshots[2].snapshot.records[0].logicalJournalHash = "c".repeat(64)),
}))
  test(`recovery rejects ${name}`, async (t) => {
    const f = await fixture(t, 3);
    change(f);
    await assert.rejects(
      recoverCheckpoints({
        snapshots: f.snapshots,
        bindings: f.bindings,
        reader: f.reader,
        now,
      }),
    );
  });
test("chain rejects arbitrary flags, raw error/credential fields and rollback phase confusion", async (t) => {
  const f = await fixture(t, 3),
    original = f.snapshots[2].snapshot;
  for (const change of [
    (s) => (s.passed = true),
    (s) => (s.records[0].token = "fixture"),
    (s) => (s.records[0].error = "raw provider"),
    (s) => (s.records[0].selector = "https://storage.googleapis.com/secret"),
    (s) => (s.records[1].phase = "rollback-discovery"),
    (s) =>
      (s.records[2].operationId =
        "projects/satsuniccode/locations/us-central1/operations/wrong"),
    (s) => (s.records[1].previousHash = H),
  ]) {
    const s = structuredClone(original);
    change(s);
    assert.throws(() => validateCheckpoint(s, f.bindings.intent));
  }
});
test("capacity and exclusive staging fail before mutation; full schema source cannot be replaced", async (t) => {
  assert.equal(checkpointCapacity(10).checkpoints, 30);
  assert.throws(() => checkpointCapacity(11), /CAPACITY/);
  const f = await fixture(t);
  const directory = path.join(f.directory, "stage");
  await stageCheckpoint(directory, f.snapshots[0].snapshot, f.bindings, now);
  await assert.rejects(
    stageCheckpoint(directory, f.snapshots[0].snapshot, f.bindings, now),
    /EEXIST/,
  );
  assert.equal((await fs.readdir(directory)).length, 3);
});
test("request admission rejects broader function/IAM writes and unmatched upload bytes", () => {
  for (const request of [
    {
      url: "https://cloudfunctions.googleapis.com/v2/projects/satsuniccode/locations/us-central1/functions/createDsaRunV1?updateMask=buildConfig.source",
      method: "PATCH",
      body: {},
      authenticated: true,
      contentType: "application/json",
    },
    {
      url: "https://run.googleapis.com/v2/projects/satsuniccode/locations/us-central1/services/publicdiscovery:setIamPolicy",
      method: "POST",
      body: {},
      authenticated: true,
      contentType: "application/json",
    },
    {
      url: `https://upload-firebasehosting.googleapis.com/upload/sites/satsuniccode/versions/new123/files/${H}`,
      method: "POST",
      body: Buffer.from("wrong"),
      authenticated: true,
      contentType: "application/octet-stream",
    },
  ])
    assert.throws(() => checkpointRequestHash(request), /TARGET/);
});
test("confirmed group uses separate two-record transition and cannot be redispatched", async (t) => {
  const f = await fixture(t),
    intent = f.bindings.intent,
    b = Buffer.from("synthetic-gzip-object"),
    h = sha256(b),
    config = {};
  const group = {
    schemaVersion: 1,
    kind: "feedcode-hosting-staged-upload-group-v1",
    version: "sites/satsuniccode/versions/new123",
    previousHosting: intent.previousHosting,
    configHash: digest(config),
    populateHash: H,
    intentHash: digest(intent),
    sourceHash: H,
    payloadHash: H,
    concurrency: 1,
    files: [{ path: "/new.js", hash: h }],
    uploads: [{ sha256: h, size: b.length }],
    maxRequests: 1,
    maxBytes: b.length,
  };
  const armed = nextCheckpoint(
    null,
    intent,
    {
      phase: "forward",
      target: "hosting",
      state: "GROUP_ARMED",
      requestHash: digest(group),
      selector: group.version,
      operationId: null,
      responseHash: null,
      logicalJournalHash: digest(f.snapshots[0].snapshot.logicalJournal),
      recordedAt: new Date(now - 1000).toISOString(),
      group,
    },
    f.snapshots[0].snapshot.logicalJournal,
  );
  f.snapshots[0] = f.store(armed, 100);
  let written = false,
    calls = 0;
  const http = async (u, o = {}) => {
    if (o.method) {
      calls++;
      written = true;
      return {};
    }
    if (u.includes("/releases"))
      return { releases: [{ version: { name: intent.previousHosting } }] };
    if (u.includes("/files?")) {
      const status = new URL(u).searchParams.get("status");
      return {
        files: (status === "ACTIVE" ? written : !written)
          ? [{ path: "/new.js", hash: h, status }]
          : [],
      };
    }
    return { name: group.version, status: "CREATED", config };
  };
  const args = {
    bindings: f.bindings,
    objects: { [h]: b },
    http,
    verifyBaseline: async () => {},
    claimDirectory: f.directory,
    env,
    clock: () => now,
  };
  await assert.rejects(dispatchCheckpointUploadGroup({ ...args, handle: {} }));
  assert.equal(calls, 0);
  const handle = await f.confirm();
  const result = await dispatchCheckpointUploadGroup({ ...args, handle });
  assert.equal(calls, 1);
  assert.equal(result.operationId, null);
  await assert.rejects(dispatchCheckpointUploadGroup({ ...args, handle }));
  assert.equal(calls, 1);
  const verified = nextCheckpoint(armed, intent, {
    ...armed.records[0],
    state: "GROUP_VERIFIED",
    responseHash: digest(result),
    recordedAt: new Date(now - 900).toISOString(),
  });
  assert.equal(verified.records.length, 2);
  f.snapshots.push(f.store(verified, 101));
  const recovery = await recoverCheckpoints({
    snapshots: f.snapshots,
    bindings: f.bindings,
    reader: f.reader,
    now,
  });
  assert.equal(recovery.state, "VERIFIED_CHECKPOINT_NO_WRITE_AUTHORITY");
  assert.equal(calls, 1);
});
test("returned provider evidence remains recordable after authority expires but cannot authorize writes", async (t) => {
  const f = await fixture(t, 2),
    snapshot = f.snapshots[1].snapshot;
  snapshot.records[1].recordedAt = new Date(now + 70000).toISOString();
  f.snapshots[1] = f.store(snapshot, 101);
  f.metadata.get(101).created_at = new Date(now + 71000).toISOString();
  const handle = await confirmCheckpoint({
    ...f.snapshots[1],
    bindings: f.bindings,
    reader: f.reader,
    now: now + 72000,
  });
  await stageCheckpoint(
    path.join(f.directory, "late-response"),
    snapshot,
    f.bindings,
    now + 72000,
  );
  await assert.rejects(f.dispatch(handle, { clock: () => now + 72000 }));
  const verified = nextCheckpoint(snapshot, f.bindings.intent, {
    ...snapshot.records[1],
    state: "VERIFIED",
    recordedAt: new Date(now + 72000).toISOString(),
  });
  assert.throws(
    () =>
      nextCheckpoint(verified, f.bindings.intent, {
        ...snapshot.records[0],
        recordedAt: new Date(now + 73000).toISOString(),
      }),
    /CHAIN/,
  );
});
test("artifact creation timestamp supports GitHub whole-second precision without accepting older evidence", async (t) => {
  const f = await fixture(t),
    snapshot = f.snapshots[0].snapshot;
  snapshot.records[0].recordedAt = new Date(now - 999).toISOString();
  f.snapshots[0] = f.store(snapshot, 100);
  f.metadata.get(100).created_at = new Date(now - 1000).toISOString();
  await f.confirm();
  f.metadata.get(100).created_at = new Date(now - 2000).toISOString();
  await assert.rejects(f.confirm(), /METADATA/);
});
