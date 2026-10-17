// Synthetic contract fixtures only: no real browser, login, KMS or provider call.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import {
  canonical,
  sha256,
  payloadDigest,
} from "../../scripts/release/core.mjs";
import {
  keyFingerprint,
  createKmsEnvelope,
} from "../../scripts/release/kms.mjs";
import { checkAssessment } from "../../scripts/release/evidence.mjs";
import { publicDiscoveryPartition } from "../../scripts/release/successor-contract.mjs";
import {
  signSuccessorIntent,
  successorAssetUnion,
} from "../../scripts/release/successor-lifecycle.mjs";
import {
  createObservationRequest,
  verifyScopedObservations,
  signScopedObservations,
  verifyScopedObservationSignature,
} from "../../scripts/release/successor-observation.mjs";
const digest = (v) => sha256(canonical(v));
const H = "a".repeat(64),
  revision = "b".repeat(40),
  now = Date.parse("2026-10-17T12:00:00Z");
const key = generateKeyPairSync("rsa", { modulusLength: 3072 });
const pem = key.publicKey.export({ type: "spki", format: "pem" });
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
const signer = async (bytes) =>
  sign("sha256", bytes, {
    key: key.privateKey,
    padding: constants.RSA_PKCS1_PADDING,
  }).toString("base64");
const uiNames = [
  "routes-en",
  "routes-vi",
  "removed-ui",
  "account",
  "profile",
  "progress",
];
const checks = [...uiNames, "assets", "catalog", "anonymous-denial"];
const png = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aF9sAAAAASUVORK5CYII=",
  "base64",
);
async function fixture(t, required = checks) {
  const directory = await fs.mkdtemp(
    path.join(os.tmpdir(), "successor-observation-"),
  );
  await fs.chmod(directory, 0o700);
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const files = [
    "firebase.json",
    "firestore.rules",
    "firestore.indexes.json",
    "database.rules.json",
    "storage.rules",
    "hosting/index.html",
    "functions/package.json",
    "functions/package-lock.json",
    "functions/lib/functions/src/index.js",
    "runner/supervisor.py",
  ]
    .sort()
    .map((p) => ({ path: p, sha256: sha256(p) }));
  const manifest = {
    schemaVersion: 1,
    project: "satsuniccode",
    revision,
    files,
    functions: [{ id: "publicDiscovery", region: "us-central1" }],
    productionSourceHash: H,
    productionConfigHash: H,
    runnerSourceHash: digest(files.filter((f) => f.path.startsWith("runner/"))),
  };
  manifest.payloadHash = payloadDigest(manifest);
  const producer = {
    revision,
    payloadHash: manifest.payloadHash,
    runId: 19,
    runAttempt: 1,
    candidate: { id: 100, digest: H },
    aggregate: { id: 101, digest: H },
  };
  const admission = {
    reference: producer,
    candidateManifestHash: digest(manifest),
  };
  const authority = {
    actorRef: "operator:synthetic-test",
    approvalRef: "approval:synthetic-test",
    approvalArtifactHash: H,
  };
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
  candidate[0].sourceHash = sha256("next-discovery");
  const retention = successorAssetUnion(
    [{ path: "hosting/robots.txt", sha256: H }],
    [
      { path: "hosting/robots.txt", sha256: H },
      { path: "hosting/assets/new-abcdefgh.js", sha256: H },
    ],
  );
  const partition = publicDiscoveryPartition(baseline, candidate, [
    "publicDiscovery",
  ]);
  const intent = {
    schemaVersion: 1,
    project: "satsuniccode",
    kind: "reviewed-successor-intent-v1",
    scope: "hosting-publicDiscovery-only",
    targets: ["hosting", "functions:publicDiscovery"],
    admissionHash: digest(admission),
    baselineHash: digest(baseline),
    partitionHash: digest(partition),
    retentionHash: digest(retention),
    authorityHash: digest(authority),
    payloadHash: manifest.payloadHash,
    revision,
    executionRunId: 20,
    executionRunAttempt: 1,
    previousHosting: "sites/satsuniccode/versions/old123",
    issuedAt: new Date(now - 30000).toISOString(),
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
  const journal = [];
  const hostingVersion = "sites/satsuniccode/versions/new123";
  const events = [
    { state: "PREPARED" },
    ...[
      ["hosting", hostingVersion],
      ["functions:publicDiscovery", "operations/fixture1"],
    ].flatMap(([target, operationId]) => [
      { state: "DEPLOYING", target, phase: "forward" },
      { state: "DEPLOYING", target, phase: "forward", operationId },
      { state: "STEP_VERIFIED", target, phase: "forward", operationId },
    ]),
    { state: "DEPLOYED_PENDING_ACCEPTANCE" },
  ];
  for (const event of events)
    journal.push({
      ...event,
      intentHash: digest(intent),
      sequence: journal.length,
      previousHash: journal.length ? digest(journal.at(-1)) : null,
      recordedAt: new Date(now - 20000 + journal.length * 1000).toISOString(),
    });
  const ui = Object.fromEntries(
    uiNames.map((name) => [
      name,
      {
        route:
          name === "routes-vi"
            ? "/dsa?lang=vi"
            : name === "routes-en"
              ? "/dsa?lang=en"
              : `/${name}`,
        locale: name === "routes-vi" ? "vi" : "en",
        assertions: [
          {
            id: "page-state",
            kind: name === "removed-ui" ? "absent" : "text",
            text: name === "removed-ui" ? null : "Fixture resolved",
          },
        ],
      },
    ]),
  );
  const request = createObservationRequest(
    {
      actorRef: authority.actorRef,
      producer,
      sourceHash: H,
      deploymentJournalHash: digest(journal),
      hostingVersion,
      functionPartitionHash: digest(partition.expected),
      assets: retention.files,
      ui,
      requiredChecks: required,
      deployedAt: journal.at(-1).recordedAt,
      expiresAt: new Date(now + 60000).toISOString(),
    },
    now - 10000,
  );
  const bindings = {
    intent,
    expected: structuredClone(intent),
    envelope,
    policy,
    manifest,
    journal,
    baseline,
    candidate,
    retention,
    authority,
    admission,
  };
  const put = async (file, value) => {
    const bytes = Buffer.isBuffer(value)
      ? value
      : Buffer.from(canonical(value));
    await fs.writeFile(path.join(directory, file), bytes, { mode: 0o600 });
    return { file, sha256: sha256(bytes) };
  };
  const bundle = {
    schemaVersion: 1,
    kind: "feedcode-manual-successor-observations-v1",
    requestHash: digest(request),
    actorRef: request.actorRef,
    browser: {},
  };
  for (const name of uiNames) {
    const screenshot = await put(`${name}.png`, png);
    bundle.browser[name] = await put(`${name}.json`, {
      schemaVersion: 1,
      kind: "feedcode-native-browser-observation-v1",
      check: name,
      requestHash: digest(request),
      nonce: request.nonce,
      origin: request.origin,
      observedAt: new Date(now - 5000).toISOString(),
      actorRef: request.actorRef,
      toolOperationRef: `native/synthetic/${name}`,
      route: ui[name].route,
      locale: ui[name].locale,
      assertions: ui[name].assertions.map((a) => ({
        ...a,
        count: a.kind === "absent" ? 0 : 1,
      })),
      screenshot,
      requestEvidence: ["account", "profile", "progress"].includes(name)
        ? {
            endpoint:
              name === "progress" ? "getLearningProgress" : "getLearnerProfile",
            httpStatus: 200,
            rpcEnvelope: "result",
            errorCategory: null,
            requestRef: `request/synthetic/${name}`,
          }
        : null,
    });
  }
  const catalog = Array.from({ length: 450 }, (_, i) =>
    ["en", "vi"].map((locale) => ({
      slug: `fixture-${i}`,
      locale,
      aliasTarget: "v1",
      publishedVersion: "v1",
    })),
  ).flat();
  const provider = {
    schemaVersion: 1,
    kind: "feedcode-successor-provider-observation-v1",
    requestHash: digest(request),
    nonce: request.nonce,
    origin: request.origin,
    observedAt: new Date(now - 8000).toISOString(),
    operationRefs: ["provider/synthetic/initial"],
    hostingVersion,
    functionPartitionHash: request.functionPartitionHash,
    assets: retention.files,
    catalog,
    anonymousDenial: {
      endpoint: "getLearnerProfile",
      httpStatus: 401,
      errorCategory: "unauthenticated",
      requestRef: "request/synthetic/denied",
    },
  };
  bundle.provider = await put("provider.json", provider);
  bundle.freshProvider = await put("fresh.json", {
    ...provider,
    observedAt: new Date(now - 1000).toISOString(),
    operationRefs: ["provider/synthetic/fresh"],
  });
  const edit = async (ref, change) => {
    const value = JSON.parse(await fs.readFile(path.join(directory, ref.file)));
    change(value);
    Object.assign(ref, await put(ref.file, value));
  };
  return { request, bundle, directory, bindings, now, put, edit };
}
test("manual witness binds private artifacts, signature and scope without full acceptance", async (t) => {
  const f = await fixture(t);
  const { record, envelope } = await signScopedObservations(f, {
    policy,
    context,
    signPort: signer,
  });
  assert.equal(record.state, "ACCEPTED_SCOPED");
  assert.equal(record.provenance, "MANUAL_OPERATOR_WITNESS_NOT_AUTONOMOUS_CI");
  assert.equal(record.runner, "NOT_VERIFIED_OUTSIDE_SCOPE");
  assert.throws(
    () => checkAssessment(record, f.bindings.manifest, digest(policy), now),
    /ASSESSMENT_BINDING/,
  );
  assert.deepEqual(
    verifyScopedObservationSignature(
      record,
      envelope,
      policy,
      f.request,
      context,
      now,
    ),
    record,
  );
  assert.throws(
    () =>
      verifyScopedObservationSignature(
        { ...record, bundleHash: H },
        envelope,
        policy,
        f.request,
        context,
        now,
      ),
    /SIGNATURE|SUBJECT/,
  );
  assert.throws(
    () =>
      verifyScopedObservationSignature(
        record,
        envelope,
        policy,
        f.request,
        { ...context, runAttempt: 2 },
        now,
      ),
    /BINDING/,
  );
  assert.throws(
    () =>
      verifyScopedObservationSignature(
        record,
        envelope,
        policy,
        f.request,
        context,
        now + 70000,
      ),
    /EXPIRED/,
  );
  for (const delta of [
    { payloadHash: H },
    { fullProductReadiness: "PASSED" },
    { provenance: "AUTONOMOUS_CI" },
    { runner: "PASSED" },
    { unverifiedChecks: [] },
    { issuedAt: new Date(now + 1000).toISOString() },
  ]) {
    const changed = { ...record, ...delta };
    const sig = await createKmsEnvelope(
      Buffer.from(canonical(changed)),
      "successor-observation.json",
      policy,
      context,
      signer,
    );
    assert.throws(
      () =>
        verifyScopedObservationSignature(
          changed,
          sig,
          policy,
          f.request,
          context,
          now,
        ),
      /BINDING|FIELDS/,
    );
  }
  const wrongSubject = await createKmsEnvelope(
    Buffer.from(canonical(record)),
    "successor-acceptance.json",
    policy,
    context,
    signer,
  );
  assert.throws(
    () =>
      verifyScopedObservationSignature(
        record,
        wrongSubject,
        policy,
        f.request,
        context,
        now,
      ),
    /BINDING/,
  );
});
test("required App Check or owner isolation remains pending and cannot be signed", async (t) => {
  for (const check of ["appCheck", "ownerIsolation"]) {
    const f = await fixture(t, [...checks, check]);
    const r = await verifyScopedObservations(f);
    assert.equal(r.state, "DEPLOYED_PENDING_ACCEPTANCE");
    assert.deepEqual(r.missingRequiredChecks, [check]);
    await assert.rejects(
      signScopedObservations(f, {
        policy,
        context,
        signPort: () => assert.fail("must not sign"),
      }),
      /PENDING/,
    );
  }
});
for (const [name, change] of Object.entries({
  authority: (f) => (f.bindings.authority.actorRef = "different"),
  admission: (f) => (f.bindings.admission.candidateManifestHash = H),
  journalHash: (f) => (f.request.deploymentJournalHash = H),
  unknownJournal: (f) => (f.bindings.journal[1].state = "UNKNOWN"),
  brokenChain: (f) => (f.bindings.journal[3].previousHash = H),
  missingJournal: (f) => f.bindings.journal.splice(1, 1),
  producer: (f) => (f.request.producer.runAttempt = 2),
  payload: (f) => (f.request.producer.payloadHash = H),
  source: (f) => (f.request.sourceHash = "c".repeat(64)),
  hosting: (f) =>
    (f.request.hostingVersion = "sites/satsuniccode/versions/wrong"),
  partition: (f) => (f.request.functionPartitionHash = H),
  origin: (f) => (f.request.origin = "http://localhost:5173"),
  expired: (f) => (f.now += 70000),
  future: (f) => (f.request.issuedAt = new Date(now + 1).toISOString()),
  traversal: (f) => (f.bundle.browser.account.file = "../outside.json"),
  duplicate: (f) => (f.bundle.browser.profile = f.bundle.browser.account),
  missingBrowser: (f) => delete f.bundle.browser.progress,
  flags: (f) => (f.bundle.passed = true),
  digest: (f) => (f.bundle.provider.sha256 = H),
}))
  test(`reject ${name}`, async (t) => {
    const f = await fixture(t);
    change(f);
    await assert.rejects(verifyScopedObservations(f));
  });
for (const [name, change] of Object.entries({
  noAuth: (v) => (v.requestEvidence = null),
  anonymous: (v) => (v.requestEvidence.httpStatus = 401),
  errorEnvelope: (v) => (v.requestEvidence.rpcEnvelope = "error"),
  unresolved: (v) => (v.assertions[0].count = 0),
  wrongText: (v) => (v.assertions[0].text = "Loading"),
  wrongNonce: (v) => (v.nonce = H),
  wrongOrigin: (v) => (v.origin = "http://localhost:5173"),
  stale: (v) => (v.observedAt = new Date(now - 30000).toISOString()),
  wrongRoute: (v) => (v.route = "/login"),
  wrongLocale: (v) => (v.locale = "vi"),
  actor: (v) => (v.actorRef = "different"),
  screenshot: (v) => (v.screenshot.sha256 = H),
  genericPass: (v) => (v.passed = true),
  credentials: (v) => (v.token = "synthetic-sensitive"),
  email: (v) => (v.assertions[0].text = "fixture@example.invalid"),
  fakeSynthetic: (v) => (v.synthetic = true),
  reusedOperation: (v) => (v.toolOperationRef = "native/synthetic/routes-en"),
}))
  test(`reject browser ${name}`, async (t) => {
    const f = await fixture(t);
    await f.edit(f.bundle.browser.account, change);
    await assert.rejects(verifyScopedObservations(f));
  });
for (const [name, change] of Object.entries({
  hosting: (v) => (v.hostingVersion = "sites/satsuniccode/versions/wrong"),
  partition: (v) => (v.functionPartitionHash = H),
  asset: (v) => (v.assets[0].sha256 = "c".repeat(64)),
  count: (v) => v.catalog.pop(),
  alias: (v) => (v.catalog[0].aliasTarget = "v2"),
  duplicate: (v) => (v.catalog[0] = v.catalog[1]),
  uncheckedField: (v) => (v.catalog[0].unchecked = true),
  wrongDenial: (v) => (v.anonymousDenial.httpStatus = 200),
  stale: (v) => (v.observedAt = new Date(now - 9000).toISOString()),
  future: (v) => (v.observedAt = new Date(now + 1).toISOString()),
  replay: (v) => (v.operationRefs = ["provider/synthetic/initial"]),
  genericPass: (v) => (v.passed = true),
}))
  test(`reject provider ${name}`, async (t) => {
    const f = await fixture(t);
    await f.edit(f.bundle.freshProvider, change);
    await assert.rejects(verifyScopedObservations(f));
  });
test("catalog order is irrelevant but changed published version is not", async (t) => {
  const f = await fixture(t);
  await f.edit(f.bundle.freshProvider, (v) => v.catalog.reverse());
  assert.equal((await verifyScopedObservations(f)).state, "ACCEPTED_SCOPED");
  await f.edit(f.bundle.freshProvider, (v) => {
    v.catalog[0].aliasTarget = "v2";
    v.catalog[0].publishedVersion = "v2";
  });
  await assert.rejects(verifyScopedObservations(f), /CHANGED/);
});
test("missing, symbolic or public artifacts cannot be accepted", async (t) => {
  for (const kind of ["missing", "symlink", "public", "invalid-image"]) {
    const f = await fixture(t);
    const target = path.join(f.directory, "account.png");
    if (kind === "missing") await fs.unlink(target);
    if (kind === "symlink") {
      await fs.unlink(target);
      await fs.symlink("profile.png", target);
    }
    if (kind === "public") await fs.chmod(target, 0o644);
    if (kind === "invalid-image") {
      const ref = await f.put("account.png", Buffer.alloc(30));
      await f.edit(f.bundle.browser.account, (v) => (v.screenshot = ref));
    }
    await assert.rejects(verifyScopedObservations(f));
  }
});
