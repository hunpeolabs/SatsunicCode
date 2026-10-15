// Local RSA and provider doubles; production authority requires the real CI identity/signature/readbacks.
import test from "node:test";
import strict from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import {
  validateIntent,
  admitRemainingIntent,
  executeRemainingComponents,
  recoverPreviousHosting,
  COMPONENTS,
  AUTHORITY,
  PREFLIGHT_ARTIFACT,
  PREFLIGHT_DIGEST,
} from "../../scripts/release/component-rollout.mjs";
import {
  APP_REVISION,
  PAYLOAD,
  ARTIFACT_ID,
  ARTIFACT_DIGEST,
} from "../../scripts/release/component-preflight.mjs";
import {
  JOURNAL_ARTIFACT,
  JOURNAL_DIGEST,
  validateCompletedJournal,
  verifyCompletedState,
} from "../../scripts/release/remaining-backend.mjs";
import {
  createKmsEnvelope,
  keyFingerprint,
} from "../../scripts/release/kms.mjs";
import { loadPolicy, policyDigest } from "../../scripts/release/policy.mjs";
import { canonical, sha256 } from "../../scripts/release/core.mjs";
import {
  activeRows,
  activeSnapshotDigest,
} from "../../scripts/release/active-recovery.mjs";
import {
  firebaseDeployTimeout,
  publishedHostingFiles,
} from "../../scripts/release/provider.mjs";
const keys = generateKeyPairSync("rsa", { modulusLength: 3072 }),
  now = Date.now();
async function signed() {
  const policy = await loadPolicy();
  policy.provenance.publicKeyPem = keys.publicKey.export({
    type: "spki",
    format: "pem",
  });
  policy.provenance.keyFingerprint = keyFingerprint(
    policy.provenance.publicKeyPem,
  );
  const ctx = {
    isGithubActions: true,
    repository: policy.repository,
    workflow: policy.workflow,
    ref: policy.ref,
    revision: "a".repeat(40),
    runId: 17,
    runAttempt: 1,
  };
  const fresh = {
    backend: {
      snapshotDigest: "b".repeat(64),
      functions: { functions: [] },
      recoveryInvokers: { status: "VERIFIED", services: [] },
    },
    components: [{ component: "fixed-local-result", status: "PASS" }],
  };
  const i = {
    schemaVersion: 1,
    kind: "four-component-production-intent",
    project: "satsuniccode",
    revision: ctx.revision,
    operatorRevision: ctx.revision,
    runId: 17,
    runAttempt: 1,
    applicationRevision: APP_REVISION,
    payloadHash: PAYLOAD,
    artifactId: ARTIFACT_ID,
    artifactDigest: ARTIFACT_DIGEST,
    latestJournalArtifact: JOURNAL_ARTIFACT,
    latestJournalDigest: JOURNAL_DIGEST,
    componentPreflightArtifact: PREFLIGHT_ARTIFACT,
    componentPreflightDigest: PREFLIGHT_DIGEST,
    authority: AUTHORITY,
    components: COMPONENTS,
    noFunctionDeploy: true,
    noInvokerWrites: true,
    noIndexWrites: true,
    allowCompatibleHostingRollback: true,
    publicOrigin: "https://feedcode.me",
    previousHosting: "sites/satsuniccode/versions/34248b5bc8bc5415",
    supersedesOnly: "four-component-execution-window",
    priorExecutionWindowExpiresAt: "2026-10-15T18:00:00Z",
    issuedAt: new Date(now - 1000).toISOString(),
    expiresAt: new Date(now + 60000).toISOString(),
    snapshotDigest: fresh.backend.snapshotDigest,
    componentValidationHash: sha256(canonical(fresh.components)),
    backendReceiptHash: sha256(canonical(fresh.backend)),
    policyHash: policyDigest(policy),
  };
  const bytes = Buffer.from(JSON.stringify(i));
  const signer = async (msg) =>
    sign("sha256", msg, {
      key: keys.privateKey,
      padding: constants.RSA_PKCS1_PADDING,
    }).toString("base64");
  const envelope = await createKmsEnvelope(
    bytes,
    "component-intent.json",
    policy,
    ctx,
    signer,
  );
  return { policy, ctx, fresh, i, bytes, envelope, signer };
}
test("genuine local KMS envelope admits fresh exact readback then executes four scopes only", async () => {
  const s = await signed();
  let refresh = 0;
  const a = await admitRemainingIntent(
    s.bytes,
    s.envelope,
    s.policy,
    s.ctx,
    async () => {
      refresh++;
      return s.fresh;
    },
  );
  const calls = [],
    state = { steps: [] };
  await executeRemainingComponents(
    a,
    "local-candidate",
    {
      deploy: async (scope, root, options) => {
        calls.push(scope);
        strict.equal(options.deadline, Date.parse(s.i.expiresAt));
      },
      verify: async (c) => ({ verified: c }),
    },
    state,
    async () => {},
  );
  strict.deepEqual(calls, [
    "firestore:rules",
    "storage",
    "database",
    "hosting",
  ]);
  strict.equal(refresh, 1);
  strict.equal(state.steps.length, 4);
  strict.ok(state.steps.every((x) => x.status === "VERIFIED"));
  strict.throws(() => (a.intent.expiresAt = "forever"));
});
test("forged admission object has zero deployment effects", async () => {
  let writes = 0;
  await strict.rejects(
    executeRemainingComponents(
      { intent: {} },
      "root",
      {
        deploy: async () => {
          writes++;
        },
      },
      { steps: [] },
      async () => {},
    ),
    /CRYPTOGRAPHIC/,
  );
  strict.equal(writes, 0);
});
for (const [name, change] of [
  ["app revision", (i) => (i.applicationRevision = "b".repeat(40))],
  ["scope", (i) => (i.components = ["functions"])],
  [
    "deadline",
    (i) => (i.expiresAt = new Date(now + 3 * 3600000).toISOString()),
  ],
  ["expired", (i) => (i.expiresAt = new Date(now - 1).toISOString())],
  ["IAM permission", (i) => (i.noInvokerWrites = false)],
  ["public origin", (i) => (i.publicOrigin = "https://foreign.invalid")],
  ["journal", (i) => (i.latestJournalDigest = "b".repeat(64))],
])
  test("typed intent denies " + name, async () => {
    const s = await signed();
    change(s.i);
    strict.throws(() => validateIntent(s.i, s.ctx));
  });
test("fresh drift, wrong signature and wrong valid subject deny before writes", async () => {
  const s = await signed();
  await strict.rejects(
    admitRemainingIntent(s.bytes, s.envelope, s.policy, s.ctx, async () => ({
      ...s.fresh,
      backend: { ...s.fresh.backend, snapshotDigest: "c".repeat(64) },
    })),
    /DRIFT/,
  );
  const wrong = await createKmsEnvelope(
    s.bytes,
    "runtime-bindings.json",
    s.policy,
    s.ctx,
    s.signer,
  );
  await strict.rejects(
    admitRemainingIntent(s.bytes, wrong, s.policy, s.ctx, async () => s.fresh),
    /SIGNATURE_CONTEXT/,
  );
  const corrupt = structuredClone(s.envelope);
  corrupt.signature = Buffer.alloc(384, 1).toString("base64");
  await strict.rejects(
    admitRemainingIntent(
      s.bytes,
      corrupt,
      s.policy,
      s.ctx,
      async () => s.fresh,
    ),
  );
});
test("unknown component mutation stops without further writes", async () => {
  const s = await signed(),
    a = await admitRemainingIntent(
      s.bytes,
      s.envelope,
      s.policy,
      s.ctx,
      async () => s.fresh,
    );
  let writes = 0;
  const state = { steps: [] };
  await strict.rejects(
    executeRemainingComponents(
      a,
      "root",
      {
        deploy: async () => {
          writes++;
          throw Error("FIREBASE_WRITE_UNKNOWN");
        },
      },
      state,
      async () => {},
    ),
  );
  strict.equal(writes, 1);
  strict.equal(state.steps[0].status, "UNKNOWN_OR_FAILED");
});
test("per-component deadline and child deadline prevent late writes", async () => {
  const s = await signed(),
    a = await admitRemainingIntent(
      s.bytes,
      s.envelope,
      s.policy,
      s.ctx,
      async () => s.fresh,
    );
  let writes = 0;
  await strict.rejects(
    executeRemainingComponents(
      a,
      "root",
      {
        deploy: async () => {
          writes++;
        },
      },
      { steps: [] },
      async () => {},
      () => Date.parse(s.i.expiresAt) + 1,
    ),
    /DEADLINE/,
  );
  strict.equal(writes, 0);
  strict.equal(firebaseDeployTimeout(5000, 2000), 3000);
  strict.equal(firebaseDeployTimeout(3600000, 0), 35 * 60000);
  strict.throws(() => firebaseDeployTimeout(2000, 2000), /DEADLINE/);
});
test("rollback requires own verified Hosting version, preserves unknown stop and deadline", async () => {
  const s = await signed();
  let writes = 0,
    current = "sites/satsuniccode/versions/new";
  const ports = {
    currentHosting: async () => current,
    rollback: async () => {
      writes++;
      current = s.i.previousHosting;
    },
  };
  const state = {
    steps: [
      {
        component: "hosting",
        status: "VERIFIED",
        result: { version: current },
      },
    ],
  };
  await recoverPreviousHosting(state, s.i, ports, async () => {});
  strict.equal(writes, 1);
  strict.equal(state.recovery.status, "VERIFIED");
  await strict.rejects(
    recoverPreviousHosting(state, s.i, ports, async () => {}),
    /NO_RETRY/,
  );
  const unknown = {
    steps: [{ component: "hosting", status: "UNKNOWN_OR_FAILED" }],
  };
  await recoverPreviousHosting(unknown, s.i, ports, async () => {});
  strict.equal(writes, 1);
});
test("private discovery shell stays in manifest but is excluded from published verification", () => {
  const m = {
    files: [
      { path: "hosting/index.html" },
      { path: "hosting/assets/app.js" },
      { path: "hosting/discovery-shell.json" },
      { path: "functions/discovery-shell.json" },
    ],
  };
  strict.deepEqual(
    publishedHostingFiles(m).map((f) => f.path),
    ["hosting/index.html", "hosting/assets/app.js"],
  );
  strict.equal(m.files.length, 4);
});
const read = async (p) =>
  JSON.parse(await readFile(new URL(p, import.meta.url)));
test("historical metadata permits only the 53 proven policy transitions and denies any other source drift", async () => {
  const s = await read("./fixtures/active-bootstrap-control-plane.json"),
    m = (await read("./fixtures/failed-bootstrap-control-plane.json")).manifest,
    original = structuredClone(s),
    base = {
      ...(await read("../../config/bootstrap-active-recovery.json")),
      resources: activeRows(original),
      snapshotDigest: activeSnapshotDigest(original),
    };
  for (let i = 0; i < 53; i++)
    s.services[i].policy = { etag: "transition-" + i, bindings: [] };
  const rows = activeRows(s);
  verifyCompletedState(base, s, rows, m);
  s.services[0].policy.etag = "foreign";
  strict.throws(() => verifyCompletedState(base, s, rows, m), /DRIFT/);
  s.services[0].policy.etag = "transition-0";
  s.functions[0].buildConfig.entryPoint = "foreign";
  strict.throws(() => verifyCompletedState(base, s, rows, m), /DRIFT/);
});
async function completedJournal() {
  const b = await read("../../config/bootstrap-active-recovery.json"),
    files = Object.fromEntries(
      [
        "admission.json",
        "admission.json.signature.json",
        "assessment.json",
        "assessment.json.signature.json",
        "assessment-subject.json",
        "runtime-bindings.json",
        "runtime-bindings.json.signature.json",
      ].map((n) => [n, {}]),
    );
  const functions = b.resources.map((r) => ({
      id: r.name.split("/").at(-1),
      revision: r.revision.split("/").at(-1),
    })),
    services = b.resources.map((r) => ({
      id: r.name.split("/").at(-1),
      service: r.service,
      uid: r.uid,
      status: "VERIFIED",
    }));
  files["journal.json"] = {
    project: "satsuniccode",
    revision: APP_REVISION,
    candidate: PAYLOAD,
    status: "PARTIAL_OR_FAILED",
    mode: "bootstrap",
    preflight: {
      previousHosting: b.previousHosting,
      previousRules: {
        firestore: b.previousRules["cloud.firestore"],
        storage: b.previousRules["firebase.storage/" + b.storageBucket],
      },
    },
    steps: [
      { component: "indexes", status: "VERIFIED" },
      {
        component: "functions",
        status: "VERIFIED",
        result: {
          functionDeploySkipped: true,
          reason: "ACTIVE_SOURCE_VERIFIED",
          functions,
          recoveryInvokers: {
            status: "VERIFIED",
            mappingHash: b.invokerMappingHash,
            services,
          },
        },
      },
      {
        component: "firestore-rules",
        status: "UNKNOWN_OR_FAILED",
        code: "FIREBASE_DEPLOY_FAILED_OR_UNKNOWN",
      },
    ],
  };
  for (const r of b.resources.slice(0, 53)) {
    const id = r.name.split("/").at(-1);
    files[`recovery-invoker-${id}.intent.json`] = {
      service: r.service,
      uid: r.uid,
      etag: "local-cas",
      desiredDigest: "a".repeat(64),
    };
    files[`recovery-invoker-${id}.verified.json`] = {
      service: r.service,
      uid: r.uid,
      policyDigest: sha256("local-policy-" + id),
    };
  }
  return { b, files };
}
test("latest 53 paired receipts reconstruct exact 76 UID inventory", async () => {
  const { b, files } = await completedJournal();
  const result = validateCompletedJournal(files, b);
  strict.equal(result.rows.length, 76);
  strict.equal(result.receipt.services.length, 76);
});
for (const [name, change] of [
  [
    "missing receipt",
    (files) =>
      delete files[
        Object.keys(files).find((n) => n.endsWith(".verified.json"))
      ],
  ],
  [
    "unknown outcome",
    (files) => (files["recovery-invoker-x.unknown.json"] = {}),
  ],
  [
    "foreign UID",
    (files) =>
      (files[Object.keys(files).find((n) => n.endsWith(".verified.json"))].uid =
        "foreign"),
  ],
  [
    "duplicate function",
    (files) =>
      (files["journal.json"].steps[1].result.functions[0].id =
        files["journal.json"].steps[1].result.functions[1].id),
  ],
  [
    "backend redeploy",
    (files) =>
      (files["journal.json"].steps[1].result.functionDeploySkipped = false),
  ],
  [
    "wrong failed phase",
    (files) => (files["journal.json"].steps[2].component = "hosting"),
  ],
  [
    "foreign mapping",
    (files) =>
      (files["journal.json"].steps[1].result.recoveryInvokers.mappingHash =
        "foreign"),
  ],
])
  test("latest incident rejects " + name, async () => {
    const { b, files } = await completedJournal();
    change(files);
    strict.throws(() => validateCompletedJournal(files, b));
  });
test("deploy cache lives only in copied workspace and cannot dirty immutable candidate", async (t) => {
  const { mkdtemp, mkdir, writeFile, rm } = await import("node:fs/promises"),
    os = await import("node:os"),
    path = await import("node:path");
  const { syntheticCandidate } = await import("./fixtures.mjs"),
    { verifyCandidate } = await import("../../scripts/release/core.mjs"),
    { prepareDeployWorkspace } =
      await import("../../scripts/release/component-rollout.mjs");
  const root = await mkdtemp(path.join(os.tmpdir(), "sealed-source-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const m = await syntheticCandidate(root),
    workspace = await prepareDeployWorkspace(root);
  t.after(() => rm(workspace, { recursive: true, force: true }));
  await mkdir(path.join(workspace, ".firebase"));
  await writeFile(path.join(workspace, ".firebase/cache"), "fake CLI cache");
  await writeFile(path.join(workspace, "firebase-debug.log"), "fake CLI debug");
  await verifyCandidate(root, m.revision);
  await strict.rejects(verifyCandidate(workspace, m.revision));
});
test("actual smoke candidate loading uses immutable application revision when operator differs", async (t) => {
  const { mkdtemp, rm } = await import("node:fs/promises"),
    os = await import("node:os"),
    path = await import("node:path");
  const { syntheticCandidate } = await import("./fixtures.mjs"),
    { saveJson } = await import("../../scripts/release/core.mjs"),
    { verifySmokeInput } =
      await import("../../scripts/release/smoke-input.mjs");
  const root = await mkdtemp(path.join(os.tmpdir(), "smoke-app-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  const m = await syntheticCandidate(root);
  m.revision = APP_REVISION;
  await saveJson(path.join(root, "manifest.json"), m);
  const operator = "b".repeat(40),
    j = {
      mode: "targeted-public-production",
      revision: operator,
      applicationRevision: APP_REVISION,
      intentDigest: "a".repeat(64),
      phase: "four-component-continuation",
      candidate: m.payloadHash,
    };
  const actual = await verifySmokeInput(j, root, operator);
  strict.equal(actual.manifest.revision, APP_REVISION);
  strict.equal(actual.origin, "https://feedcode.me");
  await strict.rejects(
    verifySmokeInput({ ...j, applicationRevision: operator }, root, operator),
  );
});
test("rollback rechecks live deadline after asynchronous reads and persistence before any POST", async () => {
  const s = await signed();
  let time = Date.parse(s.i.expiresAt) - 1000,
    writes = 0;
  const state = {
    steps: [
      {
        component: "hosting",
        status: "VERIFIED",
        result: { version: "sites/satsuniccode/versions/new" },
      },
    ],
  };
  await strict.rejects(
    recoverPreviousHosting(
      state,
      s.i,
      {
        currentHosting: async () => "sites/satsuniccode/versions/new",
        rollback: async () => {
          writes++;
        },
      },
      async () => {
        time = Date.parse(s.i.expiresAt) + 1;
      },
      () => time,
    ),
    /DEADLINE/,
  );
  strict.equal(writes, 0);
  strict.equal(state.recovery.status, "NOT_RUN_DEADLINE_EXPIRED");
});
test("recovery uses the same exact signed subject/run validator as execution", async () => {
  const s = await signed(),
    { verifyRemainingEnvelope } =
      await import("../../scripts/release/component-rollout.mjs");
  verifyRemainingEnvelope(s.bytes, s.envelope, s.policy, s.ctx);
  const wrong = await createKmsEnvelope(
    s.bytes,
    "runtime-bindings.json",
    s.policy,
    s.ctx,
    s.signer,
  );
  strict.throws(
    () => verifyRemainingEnvelope(s.bytes, wrong, s.policy, s.ctx),
    /SIGNATURE_CONTEXT/,
  );
  strict.throws(() =>
    verifyRemainingEnvelope(s.bytes, s.envelope, s.policy, {
      ...s.ctx,
      runId: 18,
    }),
  );
});
test("public Hosting verification rejects arbitrary origins before any credential request", async () => {
  const { verifyHosting } = await import("../../scripts/release/provider.mjs");
  await strict.rejects(
    verifyHosting({ files: [] }, "https://foreign.invalid"),
    /UNAPPROVED_PUBLIC_HOSTING_ORIGIN/,
  );
});
