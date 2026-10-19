// Entire split graph with actual preparation/ports/WAL ZIP verification.
// Synthetic HTTP is the sole provider; no credentials or external network.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import { canonical, sha256, inventory } from "../../scripts/release/core.mjs";
import { keyFingerprint } from "../../scripts/release/kms.mjs";
import {
  prepareSuccessorExecution,
  readSuccessorAuthority,
} from "../../scripts/release/successor-preparation.mjs";
import { successorExecutionPorts } from "../../scripts/release/successor-execution-ports.mjs";
import {
  signSuccessorIntent,
  createSuccessorJournal,
  readSuccessorJournal,
} from "../../scripts/release/successor-lifecycle.mjs";
import {
  initialSuccessorEngine,
  armSuccessorStep,
  dispatchSuccessorStep,
  verifySuccessorStep,
  sealSuccessorStep,
  startSuccessorRollback,
} from "../../scripts/release/successor-engine.mjs";
import { checkpointName } from "../../scripts/release/successor-checkpoint.mjs";
import { recoverSuccessorRun } from "../../scripts/release/successor-cli.mjs";
const digest = (v) => sha256(canonical(v)),
  H = "a".repeat(64),
  revision = "b".repeat(40),
  key = generateKeyPairSync("rsa", { modulusLength: 3072 }),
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
  GITHUB_ACTOR: "fixture-admin",
  GITHUB_TRIGGERING_ACTOR: "fixture-admin",
};
const zip = (files) =>
  execFileSync(
    "python3",
    [
      "-c",
      "import io,zipfile,json,sys; b=io.BytesIO(); z=zipfile.ZipFile(b,'w'); [z.writestr(k,v) for k,v in json.load(sys.stdin).items()]; z.close(); sys.stdout.buffer.write(b.getvalue())",
    ],
    { input: JSON.stringify(files) },
  );
const shellFor = (name) => {
  const template = `<html><head><!--discovery-head--><script src="/assets/${name}-abcdefgh.js"></script><link href="/assets/${name}-abcdefgh.css"></head><body><!--discovery-root--></body></html>`;
  return { version: 1, template, sha256: sha256(template) };
};
async function fixture(t, { cached = false } = {}) {
  const directory = await fs.mkdtemp(
    path.join(os.tmpdir(), "successor-execution-"),
  );
  await fs.chmod(directory, 0o700);
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const config = {
    projectId: "satsuniccode",
    messagingSenderId: "295420145391",
    appId: "1:295420145391:web:abc",
    authDomain: "satsuniccode.firebaseapp.com",
    storageBucket: "satsuniccode.firebasestorage.app",
    databaseURL:
      "https://satsuniccode-default-rtdb.asia-southeast1.firebasedatabase.app",
    measurementId: "G-FIXTURE",
    apiKey: "AIza" + "a".repeat(25),
  };
  const oldRaw = {
    "/robots.txt": "fixture robots",
    "/assets/old-abcdefgh.js": "old JS",
    "/assets/old-abcdefgh.css": "old CSS",
    "/__/firebase/init.json": JSON.stringify(config),
    "/__/firebase/init.js":
      "if (typeof firebase === 'undefined') throw new Error('hosting/init-error: Firebase SDK not detected. You must include it before /__/firebase/init.js');\nfirebase.initializeApp(" +
      JSON.stringify(config) +
      ");",
  };
  const newRaw = {
    ...oldRaw,
    "/assets/new-abcdefgh.js": "new JS",
    "/assets/new-abcdefgh.css": "new CSS",
  };
  const oldShell = shellFor("old"),
    newShell = shellFor("new"),
    oldFiles = {
      "index.js": "old source",
      "discovery-shell.json": JSON.stringify(oldShell),
    },
    oldZip = zip(oldFiles),
    oldSourceHash = digest(
      Object.entries(oldFiles)
        .map(([p, v]) => ({ path: p, sha256: sha256(v) }))
        .sort((a, b) => (a.path < b.path ? -1 : 1)),
    );
  const oldSource = {
      bucket: "fixture-bucket",
      object: "old.zip",
      generation: "100",
    },
    sourceKey = digest(oldSource);
  const rows = [
    "publicDiscovery",
    "getPublishedDsaV1",
    "getDsaExecutionCapabilitiesV1",
    "createDsaRunV1",
    "createDsaSubmissionV1",
    "getDsaExecutionJobV1",
    "cancelDsaExecutionV1",
    "dispatchDsaExecutionV1",
    "recoverDsaExecutionsV1",
  ].map((id) => ({
    id,
    region: "us-central1",
    sourceHash: id === "publicDiscovery" ? oldSourceHash : sha256(id),
    configHash: H,
  }));
  const root = path.join(directory, "admission/candidate");
  await fs.mkdir(path.join(root, "functions"), { recursive: true });
  await fs.mkdir(path.join(root, "hosting/assets"), { recursive: true });
  for (const [p, v] of Object.entries({
    "index.js": "new source",
    "discovery-shell.json": JSON.stringify(newShell),
  }))
    await fs.writeFile(path.join(root, "functions", p), v);
  for (const [p, v] of Object.entries({
    "robots.txt": oldRaw["/robots.txt"],
    "assets/new-abcdefgh.js": "new JS",
    "assets/new-abcdefgh.css": "new CSS",
    "discovery-shell.json": JSON.stringify(newShell),
  }))
    await fs.writeFile(path.join(root, "hosting", p), v);
  const newSourceHash = digest(await inventory(path.join(root, "functions"))),
    manifest = { revision, payloadHash: H, files: await inventory(root) };
  const admission = {
    status: "PRODUCER_BUNDLES_VERIFIED_NOT_DEPLOYMENT_AUTHORITY",
    candidateManifestHash: digest(manifest),
    reference: { revision, payloadHash: H },
    execution: { runId: "20", runAttempt: "1" },
  };
  await fs.writeFile(
    path.join(directory, "admission/admission.json"),
    JSON.stringify(admission),
  );
  const oldName = "sites/satsuniccode/versions/old123",
    newName = "sites/satsuniccode/versions/new123",
    hostingConfig = {
      rewrites: [
        {
          source: "**",
          function: { functionId: "publicDiscovery", region: "us-central1" },
        },
      ],
    },
    oldMap = Object.fromEntries(
      Object.entries(oldRaw).map(([p, b]) => [p, sha256(b)]),
    );
  const versions = new Map([
      [
        oldName,
        {
          name: oldName,
          config: hostingConfig,
          status: "FINALIZED",
          active: oldMap,
          pending: {},
        },
      ],
    ]),
    provider = {
      live: oldName,
      source: oldSourceHash,
      zip: null,
      fail: null,
      oom: false,
      deletedRollback: false,
      mutationCount: 0,
      uploads: 0,
    };
  let prepared;
  const baselinePort = async (directory) => {
    await fs.mkdir(directory, { mode: 0o700 });
    await fs.mkdir(path.join(directory, sourceKey));
    await fs.writeFile(path.join(directory, `${sourceKey}.zip`), oldZip);
    for (const [p, v] of Object.entries(oldFiles))
      await fs.writeFile(path.join(directory, sourceKey, p), v);
    const functions = structuredClone(rows);
    functions[0].sourceHash = provider.source;
    return {
      functions,
      versions: [
        {
          id: "publicDiscovery",
          platform: "gcfv2",
          source: oldSource,
          sourceKey,
          archiveHash: sha256(oldZip),
        },
      ],
    };
  };
  const http = async (url, options = {}) => {
    const u = new URL(url),
      p = u.pathname,
      m = options.method ?? "GET";
    if (m !== "GET") {
      provider.mutationCount++;
      if (provider.fail === "before") throw Error("synthetic lost ACK");
    }
    if (u.hostname === "feedcode.me") {
      if (p === "/")
        return Buffer.from(
          (provider.source === oldSourceHash ? oldShell : newShell).template,
        );
      const bytes = newRaw[p];
      assert.notEqual(bytes, undefined, p);
      return Buffer.from(bytes);
    }
    if (u.hostname === "storage.googleapis.com") {
      if (m === "PUT") {
        assert.equal(options.authenticated, false);
        provider.zip = Buffer.from(options.body);
        if (provider.fail === "source-ack")
          throw Error("synthetic lost source ACK");
        return {};
      }
      if (p.includes("old.zip")) {
        if (provider.deletedRollback)
          throw Error("synthetic missing old generation");
        return oldZip;
      }
      return u.searchParams.get("alt") === "media"
        ? provider.zip
        : { generation: "200" };
    }
    if (p.endsWith("/releases")) {
      if (m === "GET")
        return { releases: [{ version: { name: provider.live } }] };
      provider.live = u.searchParams.get("versionName");
      return { name: "sites/satsuniccode/releases/release123" };
    }
    if (p.endsWith("/versions") && m === "POST") {
      versions.set(newName, {
        name: newName,
        status: "CREATED",
        config: options.body.config,
        active: Object.fromEntries(
          ["/__/firebase/init.js", "/__/firebase/init.json"].map((p) => [
            p,
            oldMap[p],
          ]),
        ),
        pending: {},
      });
      return { name: newName };
    }
    if (p.endsWith(":populateFiles")) {
      const v = versions.get(newName);
      for (const [f, h] of Object.entries(options.body.files))
        (cached || Object.hasOwn(oldMap, f) ? v.active : v.pending)[f] = h;
      return {
        uploadRequiredHashes: [...new Set(Object.values(v.pending))],
        uploadUrl: `https://upload-firebasehosting.googleapis.com/upload/${newName}/files`,
      };
    }
    if (u.hostname === "upload-firebasehosting.googleapis.com") {
      provider.uploads++;
      const v = versions.get(newName),
        h = p.split("/").at(-1);
      assert.equal(sha256(options.body), h);
      for (const [f, value] of Object.entries(v.pending))
        if (value === h) {
          v.active[f] = h;
          delete v.pending[f];
        }
      if (provider.fail === "upload-ack")
        throw Error("synthetic lost upload ACK");
      return {};
    }
    if (p.endsWith("/files")) {
      const name = p.slice("/v1beta1/".length, -"/files".length),
        v = versions.get(name),
        status = u.searchParams.get("status");
      return {
        files: Object.entries(status === "ACTIVE" ? v.active : v.pending).map(
          ([path, hash]) => ({ path, hash, status }),
        ),
      };
    }
    if (p.includes("/versions/")) {
      const v = versions.get(p.slice("/v1beta1/".length));
      if (m === "PATCH") v.status = "FINALIZED";
      return { name: v.name, status: v.status, config: v.config };
    }
    if (p.endsWith(":generateUploadUrl"))
      return {
        uploadUrl:
          "https://storage.googleapis.com/fixture-bucket/new.zip?signature=fixture",
        storageSource: { bucket: "fixture-bucket", object: "new.zip" },
      };
    if (p.endsWith("/functions/publicDiscovery") && m === "PATCH") {
      assert.deepEqual(Object.keys(options.body.buildConfig), ["source"]);
      provider.source =
        options.body.buildConfig.source.storageSource.generation === "100"
          ? oldSourceHash
          : newSourceHash;
      if (provider.fail === "function-ack")
        throw Error("synthetic lost Function ACK");
      return {
        name: `projects/satsuniccode/locations/us-central1/operations/op${provider.source === oldSourceHash ? "old" : "new"}`,
      };
    }
    if (p.includes("/operations/"))
      return {
        name: p.slice("/v2/".length),
        done: true,
        ...(provider.fail === "operation-error" ? { error: { code: 13 } } : {}),
      };
    throw Error(`Unexpected synthetic request ${m} ${p}`);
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
    triggering_actor: { login: env.GITHUB_ACTOR },
  };
  const artifacts = new Map(),
    archives = new Map(),
    reader = {
      json: async (endpoint) =>
        endpoint.includes("/permission")
          ? { permission: "admin" }
          : endpoint === "/git/ref/heads/main"
            ? { object: { sha: revision } }
            : endpoint.includes("/artifacts?")
              ? {
                  total_count: artifacts.size,
                  artifacts: [...artifacts.values()],
                }
              : endpoint.startsWith("/actions/artifacts/")
                ? structuredClone(
                    artifacts.get(Number(endpoint.split("/").at(-1))),
                  )
                : structuredClone(run),
      archive: async (id) => archives.get(id),
    };
  const authority = await readSuccessorAuthority(
    admission.reference,
    reader,
    env,
  );
  prepared = await prepareSuccessorExecution(directory, authority, env, {
    http,
    verify: async () => manifest,
    baselinePort,
  });
  const intent = prepared.intent,
    envelope = await signSuccessorIntent(
      intent,
      intent,
      policy,
      {
        isGithubActions: true,
        repository: policy.repository,
        workflow: policy.workflow,
        ref: policy.ref,
        revision,
        runId: 20,
        runAttempt: 1,
      },
      async (b) =>
        sign("sha256", b, {
          key: key.privateKey,
          padding: constants.RSA_PKCS1_PADDING,
        }).toString("base64"),
      Date.now(),
    ),
    bindings = { intent, expected: intent, envelope, policy };
  await createSuccessorJournal(
    path.join(directory, "private/journal"),
    digest(intent),
  );
  await fs.mkdir(path.join(directory, "private/claims"), { mode: 0o700 });
  const ports = () =>
    successorExecutionPorts({
      directory,
      prepared,
      bindings,
      reader,
      http,
      env,
      baselinePort,
      verify: async () => manifest,
      poll: async (observe, accept) => {
        const r = await observe();
        assert(accept(r));
        return r;
      },
    });
  const publish = (state) => {
    const bytes = zip({
        "checkpoint.json": canonical(state.snapshot) + "\n",
        "intent.json": canonical(intent) + "\n",
        "intent.signature.json": canonical(envelope) + "\n",
      }),
      id = 100 + artifacts.size,
      archiveDigest = `sha256:${sha256(bytes)}`,
      now = Date.now();
    artifacts.set(id, {
      id,
      name: checkpointName(state.snapshot),
      digest: archiveDigest,
      expired: false,
      size_in_bytes: bytes.length,
      workflow_run: {
        id: 20,
        head_sha: revision,
        head_branch: "main",
        repository_id: 1403508327,
      },
      created_at: new Date(now).toISOString(),
      expires_at: new Date(now + 86400000).toISOString(),
    });
    archives.set(id, bytes);
    return { artifactId: id, archiveDigest };
  };
  let state = initialSuccessorEngine(bindings, prepared.plan);
  const arm = async () => armSuccessorStep(state, bindings, await ports());
  const advance = async () => {
    const result = await arm();
    if (!result.upload) return;
    await dispatchSuccessorStep(state, publish(state), bindings, await ports());
    state = JSON.parse(JSON.stringify(state));
    if (state.phase === "RETURNED")
      await verifySuccessorStep(state, publish(state), bindings, await ports());
    await sealSuccessorStep(state, publish(state), bindings, await ports());
    state = JSON.parse(JSON.stringify(state));
  };
  return {
    directory,
    provider,
    prepared,
    bindings,
    reader,
    artifacts,
    archives,
    http,
    ports,
    publish,
    arm,
    advance,
    get state() {
      return state;
    },
    rows,
    versions,
    oldSourceHash,
    newSourceHash,
    run,
  };
}
test("complete preparation, eight phases and exact two-request rollback use 29 confirmed checkpoints", async (t) => {
  const f = await fixture(t);
  assert.equal(f.provider.mutationCount, 0);
  assert.equal(f.prepared.plan.checkpoints, 32);
  for (let i = 0; i < 8; i++) await f.advance();
  await f.arm();
  assert.equal(f.state.complete, true);
  assert.equal(f.state.references.length, 23);
  assert.equal(f.provider.source, f.newSourceHash);
  assert.equal(
    (await readSuccessorJournal(path.join(f.directory, "private/journal")))
      .length,
    8,
  );
  await startSuccessorRollback(f.state, f.bindings, await f.ports());
  await f.advance();
  assert.equal(f.provider.source, f.oldSourceHash);
  assert.equal(f.provider.live, "sites/satsuniccode/versions/new123");
  await f.advance();
  await f.arm();
  assert.equal(f.provider.live, "sites/satsuniccode/versions/old123");
  assert.equal(f.state.references.length, 29);
  const recovery = await recoverSuccessorRun(
    { runId: 20, runAttempt: 1, intentHash: digest(f.bindings.intent) },
    f.reader,
    policy,
    path.join(f.directory, "restored"),
  );
  assert.equal(recovery.logicalJournal.at(-1).state, "ROLLED_BACK");
  assert.equal(recovery.mutation, "NOT_RUN");
});
test("provider cache with zero required uploads skips only group, still proves all ACTIVE before finalize", async (t) => {
  const f = await fixture(t, { cached: true });
  for (let i = 0; i < 8; i++) await f.advance();
  await f.arm();
  assert.equal(f.provider.uploads, 0);
  assert.equal(f.state.references.length, 21);
  assert.equal(f.state.complete, true);
  assert.equal(f.provider.source, f.newSourceHash);
});
test("actual capacity and deleted retained rollback source block before first write", async (t) => {
  const f = await fixture(t);
  f.provider.deletedRollback = true;
  await assert.rejects(f.arm(), /missing old generation/);
  assert.equal(f.provider.mutationCount, 0);
  const g = await fixture(t);
  g.prepared.plan.checkpoints = 31;
  await assert.rejects(g.arm(), /PREPARED_BINDING/);
  assert.equal(g.provider.mutationCount, 0);
});
test("lost group ACK stops without finalize and recovers as MAY_HAVE_EXECUTED", async (t) => {
  const f = await fixture(t);
  await f.advance();
  await f.advance();
  await f.arm();
  const ref = f.publish(f.state);
  f.provider.fail = "upload-ack";
  await assert.rejects(
    dispatchSuccessorStep(f.state, ref, f.bindings, await f.ports()),
    /MAY_HAVE_EXECUTED/,
  );
  assert.equal(f.provider.uploads, 1);
  assert.equal(f.provider.live, "sites/satsuniccode/versions/old123");
  const recovery = await recoverSuccessorRun(
    { runId: 20, runAttempt: 1, intentHash: digest(f.bindings.intent) },
    f.reader,
    policy,
    path.join(f.directory, "restore"),
  );
  assert.equal(recovery.state, "MAY_HAVE_EXECUTED");
  assert.equal(recovery.mutation, "NOT_RUN");
});
test("sealed populate response and source bytes cannot be substituted between processes", async (t) => {
  const f = await fixture(t);
  await f.advance();
  await f.advance();
  f.state.locals.steps["forward:1"].response.uploadRequiredHashes = [];
  await assert.rejects(f.arm(), /SEALED_STEP_DRIFT/);
  assert.equal(f.provider.mutationCount, 2);
  const g = await fixture(t);
  await fs.writeFile(
    path.join(g.directory, "private/candidate-functions.zip"),
    "substituted",
  );
  await assert.rejects(g.arm(), /PREPARED_SOURCE_DRIFT/);
  assert.equal(g.provider.mutationCount, 0);
});
test("fresh admin authority rejects reruns, stale main, non-admin and different triggering actor", async () => {
  const baseReader = {
    json: async (endpoint) =>
      endpoint.includes("/permission") ? { permission: "write" } : {},
  };
  await assert.rejects(
    readSuccessorAuthority({ revision }, baseReader, {
      ...env,
      GITHUB_RUN_ATTEMPT: "2",
    }),
    /FRESH_MANUAL/,
  );
  await assert.rejects(
    readSuccessorAuthority({ revision }, baseReader, {
      ...env,
      GITHUB_TRIGGERING_ACTOR: "other",
    }),
    /FRESH_MANUAL/,
  );
  await assert.rejects(
    readSuccessorAuthority({ revision }, baseReader, env),
    /AUTHORITY_NOT_VERIFIED/,
  );
});
for (const [fault, index] of [
  ["source-ack", 6],
  ["function-ack", 7],
])
  test(`lost ${fault} never repeats the request or starts rollback`, async (t) => {
    const f = await fixture(t);
    for (let i = 0; i < index; i++) await f.advance();
    await f.arm();
    const ref = f.publish(f.state),
      before = f.provider.mutationCount;
    f.provider.fail = fault;
    await assert.rejects(
      dispatchSuccessorStep(f.state, ref, f.bindings, await f.ports()),
      /MAY_HAVE_EXECUTED/,
    );
    assert.equal(f.provider.mutationCount, before + 1);
    await assert.rejects(
      startSuccessorRollback(f.state, f.bindings, await f.ports()),
      /UNRESOLVED/,
    );
    await assert.rejects(
      dispatchSuccessorStep(f.state, ref, f.bindings, await f.ports()),
      /REUSED/,
    );
    assert.equal(f.provider.mutationCount, before + 1);
  });
test("terminal failed Function LRO preserves the union and cannot label deployment complete", async (t) => {
  const f = await fixture(t);
  for (let i = 0; i < 7; i++) await f.advance();
  await f.arm();
  await dispatchSuccessorStep(
    f.state,
    f.publish(f.state),
    f.bindings,
    await f.ports(),
  );
  f.provider.fail = "operation-error";
  await assert.rejects(
    verifySuccessorStep(
      f.state,
      f.publish(f.state),
      f.bindings,
      await f.ports(),
    ),
    /OPERATION_FAILED/,
  );
  assert.equal(f.state.complete, false);
  assert.equal(f.provider.live, "sites/satsuniccode/versions/new123");
  await assert.rejects(
    startSuccessorRollback(f.state, f.bindings, await f.ports()),
    /UNRESOLVED/,
  );
});
test("unchanged Function drift prevents the final source PATCH", async (t) => {
  const f = await fixture(t);
  for (let i = 0; i < 7; i++) await f.advance();
  f.rows[1].configHash = "e".repeat(64);
  await f.arm();
  const before = f.provider.mutationCount;
  await assert.rejects(
    dispatchSuccessorStep(
      f.state,
      f.publish(f.state),
      f.bindings,
      await f.ports(),
    ),
    /PARTITION_DRIFT/,
  );
  assert.equal(f.provider.mutationCount, before);
  assert.equal(f.provider.source, f.oldSourceHash);
});
test("tampered retained shell cannot release old Hosting after prior server rollback", async (t) => {
  const f = await fixture(t);
  for (let i = 0; i < 8; i++) await f.advance();
  await f.arm();
  await startSuccessorRollback(f.state, f.bindings, await f.ports());
  await f.advance();
  const prior = f.prepared.baseline.versions[0];
  await fs.writeFile(
    path.join(
      f.directory,
      "private/baseline",
      prior.sourceKey,
      "discovery-shell.json",
    ),
    JSON.stringify(shellFor("new")),
  );
  await f.arm();
  const before = f.provider.mutationCount;
  await assert.rejects(
    dispatchSuccessorStep(
      f.state,
      f.publish(f.state),
      f.bindings,
      await f.ports(),
    ),
    /EXTRACTED_SOURCE_DRIFT/,
  );
  assert.equal(f.provider.mutationCount, before);
  assert.equal(f.provider.live, "sites/satsuniccode/versions/new123");
});

for (const [label, mutate] of [
  [
    "changed init hash",
    (v) => {
      v.active["/__/firebase/init.js"] = H;
    },
  ],
  [
    "missing init file",
    (v) => {
      delete v.active["/__/firebase/init.json"];
    },
  ],
  [
    "unexpected reserved path",
    (v) => {
      v.active["/__/firebase/other.js"] = H;
    },
  ],
  [
    "app file before populate",
    (v) => {
      v.active["/assets/new-abcdefgh.js"] = H;
    },
  ],
  [
    "pending init file",
    (v) => {
      v.pending["/__/firebase/init.js"] = v.active["/__/firebase/init.js"];
      delete v.active["/__/firebase/init.js"];
    },
  ],
  [
    "duplicate active and pending",
    (v) => {
      v.pending["/__/firebase/init.js"] = v.active["/__/firebase/init.js"];
    },
  ],
]) {
  test(`initial staging denies ${label} before populate dispatch`, async (t) => {
    const f = await fixture(t);
    await f.advance();
    mutate(f.versions.get("sites/satsuniccode/versions/new123"));
    const writes = f.provider.mutationCount;
    await assert.rejects(f.advance(), /STAGED_FILES_DRIFT/);
    assert.equal(f.provider.mutationCount, writes);
    assert.equal(f.provider.live, "sites/satsuniccode/versions/old123");
  });
}
