import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import { canonical, sha256 } from "../../scripts/release/core.mjs";
import { keyFingerprint } from "../../scripts/release/kms.mjs";
import { publicDiscoveryPartition } from "../../scripts/release/successor-contract.mjs";
import {
  successorAssetUnion,
  projectSuccessorFunction,
  validateSuccessorIntent,
  signSuccessorIntent,
  verifySignedSuccessorIntent,
  createSuccessorJournal,
  readSuccessorJournal,
  executeSuccessor,
  reconcileSuccessor,
  rollbackSuccessor,
} from "../../scripts/release/successor-lifecycle.mjs";
const digest = (v) => sha256(canonical(v)),
  H = "a".repeat(64),
  revision = "b".repeat(40);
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
  runId: 9,
  runAttempt: 1,
};
const signer = async (bytes) =>
  sign("sha256", bytes, {
    key: key.privateKey,
    padding: constants.RSA_PKCS1_PADDING,
  }).toString("base64");
const old = [
  { path: "hosting/robots.txt", sha256: H },
  { path: "hosting/assets/old-12345678.js", sha256: H },
];
const next = [
  { path: "hosting/robots.txt", sha256: H },
  { path: "hosting/assets/new-abcdefgh.js", sha256: H },
];
async function fixture(t) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), "successor-journal-"));
  t.after(() => fs.rm(temp, { recursive: true, force: true }));
  const baseline = [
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
    sourceHash: sha256(id),
    configHash: H,
  }));
  const candidate = structuredClone(baseline);
  candidate[0].sourceHash = sha256("newDiscovery");
  const retention = successorAssetUnion(old, next),
    now = Date.now();
  const intent = {
    schemaVersion: 1,
    project: "satsuniccode",
    kind: "reviewed-successor-intent-v1",
    scope: "hosting-publicDiscovery-only",
    targets: ["hosting", "functions:publicDiscovery"],
    admissionHash: H,
    baselineHash: digest(baseline),
    partitionHash: digest(
      publicDiscoveryPartition(baseline, candidate, ["publicDiscovery"]),
    ),
    retentionHash: digest(retention),
    authorityHash: H,
    payloadHash: H,
    revision,
    executionRunId: 9,
    executionRunAttempt: 1,
    previousHosting: "sites/satsuniccode/versions/abc123",
    issuedAt: new Date(now - 1000).toISOString(),
    expiresAt: new Date(now + 60000).toISOString(),
  };
  const envelope = await signSuccessorIntent(
    intent,
    intent,
    policy,
    context,
    signer,
    now,
  );
  const directory = path.join(temp, "journal");
  await createSuccessorJournal(directory, digest(intent));
  const order = [],
    ports = {
      verifyBaseline: async () => order.push("baseline"),
      deployHostingUnion: async () => {
        order.push("hosting");
        return { operationId: "hosting/op1" };
      },
      verifyHostingUnion: async () => order.push("union"),
      deployPublicDiscovery: async () => {
        order.push("discovery");
        return { operationId: "functions/op2" };
      },
      readFunctions: async () => {
        order.push("readback");
        return candidate;
      },
    };
  return {
    intent,
    expected: structuredClone(intent),
    envelope,
    policy,
    baseline,
    candidate,
    retention,
    directory,
    ports,
    order,
    now: () => now,
  };
}
test("asset union preserves prior chunks and rejects unsafe stable changes", () => {
  assert.equal(successorAssetUnion(old, next).files.length, 3);
  for (const changed of [
    [{ path: "hosting/robots.txt", sha256: "c".repeat(64) }],
    [{ path: "hosting/new.html", sha256: H }],
    next.slice(1),
    [{ path: "hosting/../secret", sha256: H }],
    [next[0], next[0]],
  ])
    assert.throws(() => successorAssetUnion(old, changed), /SUCCESSOR_/);
});
test("asset union retains both hashed AI Builder source assets without admitting arbitrary TSX", () => {
  const priorSource = {
    path: "hosting/assets/AiBuilderRoadmap-ZFKNf2oC.tsx",
    sha256: H,
  };
  const nextSource = {
    path: "hosting/assets/AiBuilderRoadmap-Dnzn301Z.tsx",
    sha256: "c".repeat(64),
  };
  const previous = [...old, priorSource];
  const candidate = [...next, nextSource];
  const union = successorAssetUnion(previous, candidate);
  assert.deepEqual(
    union.files.find((f) => f.path === priorSource.path),
    priorSource,
  );
  assert.deepEqual(
    union.files.find((f) => f.path === nextSource.path),
    nextSource,
  );
  for (const pathname of [
    "hosting/assets/Other-Dnzn301Z.tsx",
    "hosting/assets/AiBuilderRoadmap.tsx",
    "hosting/assets/AiBuilderRoadmap-short.tsx",
    "hosting/assets/AiBuilderRoadmap-Dnzn301Z.tsx.map",
    "hosting/assets/nested/AiBuilderRoadmap-Dnzn301Z.tsx",
  ])
    assert.throws(
      () =>
        successorAssetUnion(previous, [
          ...next,
          { ...nextSource, path: pathname },
        ]),
      /SUCCESSOR_UNSAFE_ASSET_CHANGE/,
    );
  assert.throws(
    () =>
      successorAssetUnion(previous, [
        ...next,
        { ...priorSource, sha256: nextSource.sha256 },
      ]),
    /SUCCESSOR_UNSAFE_ASSET_CHANGE/,
  );
  assert.throws(
    () => successorAssetUnion(previous, [nextSource]),
    /SUCCESSOR_STABLE_ASSET_REMOVAL/,
  );
});
test("projection includes runtime/secret/IAM/unknown config drift but ignores only version output", () => {
  const raw = {
    name: "projects/satsuniccode/locations/us-central1/functions/publicDiscovery",
    state: "ACTIVE",
    environment: "GEN_2",
    buildConfig: {
      runtime: "nodejs22",
      sourceProvenance: {
        resolvedStorageSource: { bucket: "b", object: "o", generation: "1" },
      },
      source: { storageSource: { object: "o" } },
      build: "old",
    },
    serviceConfig: {
      revision: "rev1",
      serviceAccountEmail: "sa",
      secretEnvironmentVariables: [],
      availableMemory: "256M",
    },
    eventTrigger: {
      eventType: "google.cloud.firestore.document.v1.created",
      eventFilters: [
        { attribute: "database", value: "(default)" },
        {
          attribute: "document",
          value: "jobs/{jobId}",
          operator: "match-path-pattern",
        },
      ],
    },
    updateTime: "today",
  };
  const members = [{ path: "index.js", sha256: H }],
    iam = {
      bindings: [{ role: "roles/run.invoker", members: ["allUsers"] }],
      etag: "e",
    };
  const a = projectSuccessorFunction(raw, members, iam),
    output = structuredClone(raw);
  const original = structuredClone(raw);
  output.eventTrigger.eventFilters.reverse();
  output.updateTime = "later";
  output.serviceConfig.revision = "rev2";
  output.buildConfig.build = "new";
  assert.deepEqual(
    projectSuccessorFunction(output, members, { ...iam, etag: "new" }),
    a,
  );
  for (const change of [
    (r) => (r.serviceConfig.serviceAccountEmail = "other"),
    (r) => r.serviceConfig.secretEnvironmentVariables.push({ secret: "new" }),
    (r) => (r.serviceConfig.availableMemory = "1G"),
    (r) => (r.newConfig = true),
    (r) => (r.eventTrigger.eventFilters[0].attribute = "other"),
    (r) => (r.eventTrigger.eventFilters[0].value = "other"),
    (r) => delete r.eventTrigger.eventFilters[1].operator,
    (r) => r.eventTrigger.eventFilters.pop(),
    (r) =>
      r.eventTrigger.eventFilters.push(
        structuredClone(r.eventTrigger.eventFilters[0]),
      ),
    (r) => (r.eventTrigger.eventFilters[0].futurePolicy = "changed"),
  ]) {
    const r = structuredClone(raw);
    change(r);
    assert.notEqual(
      projectSuccessorFunction(r, members, iam).configHash,
      a.configHash,
    );
  }
  assert.deepEqual(raw, original);
  assert.notEqual(
    projectSuccessorFunction(raw, members, { bindings: [] }).configHash,
    a.configHash,
  );
  assert.throws(() =>
    projectSuccessorFunction({ ...raw, state: "DEPLOYING" }, members, iam),
  );
});
test("typed signed intent rejects wrong subject context, mutations and expiry", async (t) => {
  const f = await fixture(t);
  assert.equal(
    verifySignedSuccessorIntent(
      f.intent,
      f.expected,
      f.envelope,
      policy,
      f.now(),
    ),
    digest(f.intent),
  );
  for (const field of [
    "authorityHash",
    "baselineHash",
    "payloadHash",
    "partitionHash",
    "retentionHash",
  ]) {
    const i = structuredClone(f.intent);
    i[field] = "c".repeat(64);
    assert.throws(() =>
      verifySignedSuccessorIntent(i, f.expected, f.envelope, policy, f.now()),
    );
  }
  assert.throws(
    () =>
      validateSuccessorIntent(
        { ...f.intent, success: true },
        { ...f.intent, success: true },
        f.now(),
      ),
    /FIELDS/,
  );
  assert.throws(
    () =>
      verifySignedSuccessorIntent(
        f.intent,
        f.expected,
        f.envelope,
        policy,
        f.now() + 60000,
      ),
    /EXPIRED/,
  );
  await assert.rejects(
    signSuccessorIntent(
      f.intent,
      f.expected,
      policy,
      { ...context, runAttempt: 2 },
      signer,
      f.now(),
    ),
    /EXECUTION/,
  );
});
test("fsynced intent precedes each mutation; union first; no acceptance inferred", async (t) => {
  const f = await fixture(t);
  const hosting = f.ports.deployHostingUnion;
  f.ports.deployHostingUnion = async () => {
    assert.equal(
      (await readSuccessorJournal(f.directory)).at(-1).target,
      "hosting",
    );
    return hosting();
  };
  assert.equal(
    (await executeSuccessor(f)).state,
    "DEPLOYED_PENDING_ACCEPTANCE",
  );
  assert.deepEqual(f.order, [
    "baseline",
    "hosting",
    "union",
    "baseline",
    "discovery",
    "readback",
    "union",
  ]);
  const rows = await readSuccessorJournal(f.directory);
  assert.equal(rows.at(-1).state, "DEPLOYED_PENDING_ACCEPTANCE");
  assert.equal(rows.length, 8);
  await assert.rejects(executeSuccessor(f), /ALREADY_STARTED/);
});
test("unknown hosting outcome never calls functions or retries", async (t) => {
  const f = await fixture(t);
  f.ports.deployHostingUnion = async () => {
    f.order.push("hosting");
    throw Error("network unknown");
  };
  await assert.rejects(executeSuccessor(f), /UNKNOWN/);
  assert.deepEqual(f.order, ["baseline", "hosting"]);
  await assert.rejects(executeSuccessor(f), /ALREADY_STARTED/);
  await assert.rejects(
    reconcileSuccessor(f.directory, digest(f.intent), async () => {}),
    /OPERATION_ID_UNKNOWN/,
  );
});
test("known operation readback failure can only be observed, never resumed", async (t) => {
  const f = await fixture(t);
  f.ports.verifyHostingUnion = async () => {
    throw Error("timeout");
  };
  await assert.rejects(executeSuccessor(f), /UNKNOWN/);
  let calls = 0;
  const result = await reconcileSuccessor(
    f.directory,
    digest(f.intent),
    async (id) => {
      calls++;
      return { operationId: id, state: "SUCCEEDED" };
    },
  );
  assert.equal(calls, 1);
  assert.equal(result.mutation, "NOT_RUN");
  assert.equal(result.acceptance, "NOT_VERIFIED");
  await assert.rejects(
    rollbackSuccessor({
      ...f,
      ports: {},
    }),
    /RECONCILE_FIRST/,
  );
});
test("expired mid-run stops before Functions, source/config drift stops acceptance", async (t) => {
  const f = await fixture(t);
  let current = f.now();
  f.now = () => current;
  f.ports.verifyHostingUnion = async () => {
    current += 61000;
  };
  await assert.rejects(executeSuccessor(f), /EXPIRED/);
  assert(!f.order.includes("discovery"));
  const g = await fixture(t);
  g.ports.readFunctions = async () => {
    const a = structuredClone(g.candidate);
    a[1].sourceHash = H;
    return a;
  };
  await assert.rejects(executeSuccessor(g), /UNKNOWN/);
});
test("exclusive lock and journal hash-chain corruption fail closed", async (t) => {
  const f = await fixture(t);
  await fs.mkdir(path.join(f.directory, ".lock"));
  await assert.rejects(executeSuccessor(f), /EEXIST/);
  assert.deepEqual(f.order, []);
  await fs.rmdir(path.join(f.directory, ".lock"));
  await executeSuccessor(f);
  const file = path.join(f.directory, "000001.json");
  const r = JSON.parse(await fs.readFile(file, "utf8"));
  r.target = "functions";
  await fs.writeFile(file, JSON.stringify(r));
  await assert.rejects(readSuccessorJournal(f.directory), /CHAIN/);
});
test("rollback restores prior server and verifies old assets before prior Hosting", async (t) => {
  const f = await fixture(t);
  await executeSuccessor(f);
  const order = [];
  const ports = Object.fromEntries(
    [
      "verifyRollbackAuthority",
      "restorePriorDiscovery",
      "verifyPriorServerAndShell",
      "verifyOldAssets",
      "restorePriorHosting",
      "verifyPriorHosting",
    ].map((n) => [
      n,
      async () => {
        order.push(n);
        return { operationId: `rollback/${n}` };
      },
    ]),
  );
  await rollbackSuccessor({
    ...f,
    ports,
  });
  assert.deepEqual(order, [
    "verifyRollbackAuthority",
    "restorePriorDiscovery",
    "verifyPriorServerAndShell",
    "verifyOldAssets",
    "restorePriorHosting",
    "verifyPriorHosting",
  ]);
  await assert.rejects(
    rollbackSuccessor({
      ...f,
      ports,
    }),
    /RECONCILE_FIRST/,
  );
});

for (const failure of [
  "verifyPriorServerAndShell",
  "verifyOldAssets",
  "verifyPriorHosting",
])
  test(`rollback ${failure} failure reconciles the exact returned rollback operation without writes`, async (t) => {
    const f = await fixture(t);
    await executeSuccessor(f);
    const calls = [];
    const ports = Object.fromEntries(
      [
        "verifyRollbackAuthority",
        "restorePriorDiscovery",
        "verifyPriorServerAndShell",
        "verifyOldAssets",
        "restorePriorHosting",
        "verifyPriorHosting",
      ].map((name) => [
        name,
        async () => {
          calls.push(name);
          if (name === failure) throw Error("injected readback failure");
          return { operationId: `rollback/${name}` };
        },
      ]),
    );
    await assert.rejects(
      rollbackSuccessor({ ...f, ports }),
      /ROLLBACK_UNKNOWN/,
    );
    const hosting = failure === "verifyPriorHosting",
      expectedId = `rollback/${hosting ? "restorePriorHosting" : "restorePriorDiscovery"}`;
    const last = (await readSuccessorJournal(f.directory)).at(-1);
    assert.equal(
      last.target,
      hosting ? "hosting" : "functions:publicDiscovery",
    );
    assert.equal(
      last.phase,
      hosting ? "rollback-hosting" : "rollback-discovery",
    );
    assert.equal(last.operationId, expectedId);
    const before = [...calls],
      observed = [];
    const r = await reconcileSuccessor(
      f.directory,
      digest(f.intent),
      async (id) => {
        observed.push(id);
        return { operationId: id, state: "SUCCEEDED" };
      },
    );
    assert.deepEqual(observed, [expectedId]);
    assert.deepEqual(calls, before);
    assert.equal(r.mutation, "NOT_RUN");
  });
test("rollback request with no returned ID cannot reuse a forward operation ID", async (t) => {
  const f = await fixture(t);
  await executeSuccessor(f);
  const ports = Object.fromEntries(
    [
      "verifyRollbackAuthority",
      "restorePriorDiscovery",
      "verifyPriorServerAndShell",
      "verifyOldAssets",
      "restorePriorHosting",
      "verifyPriorHosting",
    ].map((name) => [
      name,
      async () => {
        if (name === "restorePriorHosting") throw Error("lost response");
        return { operationId: `rollback/${name}` };
      },
    ]),
  );
  await assert.rejects(rollbackSuccessor({ ...f, ports }), /ROLLBACK_UNKNOWN/);
  let calls = 0;
  await assert.rejects(
    reconcileSuccessor(f.directory, digest(f.intent), async () => {
      calls++;
    }),
    /OPERATION_ID_UNKNOWN/,
  );
  assert.equal(calls, 0);
});
