import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import {
  canonical,
  sha256,
  REQUIRED_CHECKS,
} from "../../scripts/release/core.mjs";
import {
  keyFingerprint,
  createKmsEnvelope,
} from "../../scripts/release/kms.mjs";
import { verifySuccessorAcceptance } from "../../scripts/release/successor-acceptance.mjs";
import {
  successorWorkflowContext,
  admitSuccessor,
} from "../../scripts/release/successor-rollout.mjs";
const key = generateKeyPairSync("rsa", { modulusLength: 3072 }),
  pem = key.publicKey.export({ type: "spki", format: "pem" }),
  H = "a".repeat(64),
  revision = "b".repeat(40);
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
const digest = (v) => sha256(canonical(v));
const context = {
  isGithubActions: true,
  repository: policy.repository,
  workflow: policy.workflow,
  ref: policy.ref,
  revision,
  runId: 10,
  runAttempt: 1,
};
const signer = async (bytes) =>
  sign("sha256", bytes, {
    key: key.privateKey,
    padding: constants.RSA_PKCS1_PADDING,
  }).toString("base64");
async function fixture(change = () => {}) {
  const now = Date.now(),
    manifest = {
      project: "satsuniccode",
      revision,
      payloadHash: H,
      productionConfigHash: H,
      productionSourceHash: H,
      runnerSourceHash: H,
    };
  const intent = { executionRunId: 10, executionRunAttempt: 1 };
  const journal = [
    {
      state: "DEPLOYED_PENDING_ACCEPTANCE",
      intentHash: digest(intent),
      recordedAt: new Date(now - 5000).toISOString(),
    },
  ];
  const assessment = {
    schemaVersion: 2,
    ...manifest,
    policyHash: digest(policy),
    synthetic: false,
    mocked: false,
    phase: "production-acceptance",
    issuedAt: new Date(now - 1000).toISOString(),
    expiresAt: new Date(now + 60000).toISOString(),
    scope: "hosting-publicDiscovery-only",
    intentHash: digest(intent),
    deploymentJournalDigest: digest(journal),
    checks: {},
  };
  const receipts = {};
  for (const check of REQUIRED_CHECKS) {
    const proof = {
      schemaVersion: 1,
      kind: "feedcode-production-check-v1",
      check,
      environment: "production",
      project: manifest.project,
      revision,
      payloadHash: H,
      intentHash: digest(intent),
      deploymentJournalDigest: digest(journal),
      status: "PASSED",
      synthetic: false,
      mocked: false,
      observedAt: new Date(now - 2000).toISOString(),
      expiresAt: new Date(now + 60000).toISOString(),
      observationIds: ["test-fixture-observation"],
    };
    receipts[check] = Buffer.from(canonical(proof));
    assessment.checks[check] = {
      status: "PASSED",
      level: "production",
      evidenceDigest: sha256(receipts[check]),
    };
  }
  const f = { manifest, policy, intent, journal, assessment, receipts, now };
  change(f);
  f.bytes = Buffer.from(canonical(f.assessment));
  f.envelope = await createKmsEnvelope(
    f.bytes,
    "successor-acceptance.json",
    policy,
    context,
    signer,
  );
  return f;
}
test("signed synthetic fixture validates shape only; result stays scoped, not full product", async () => {
  const result = verifySuccessorAcceptance(await fixture());
  assert.equal(result.state, "ACCEPTED_SCOPED");
  assert.equal(result.fullProductReadiness, "NOT_ATTESTED_BY_SCOPED_RELEASE");
});
// Keep cases asynchronous so each malformed record is signed only with the
// ephemeral fixture key; this tests semantic rejection beyond signature checks.
for (const [name, change] of Object.entries({
  smoke: (f) => (f.assessment.phase = "anonymous-smoke"),
  old: (f) => (f.assessment.issuedAt = "2020-01-01T00:00:00.000Z"),
  payload: (f) => (f.assessment.payloadHash = "c".repeat(64)),
  mocked: (f) => (f.assessment.mocked = true),
  synthetic: (f) => (f.assessment.synthetic = true),
  missingAppCheck: (f) => delete f.assessment.checks.appCheck,
  missingAuthentication: (f) => delete f.receipts.authentication,
  local: (f) => (f.assessment.checks.acceptance.level = "local"),
  failed: (f) => (f.assessment.checks.content.status = "FAILED"),
  journal: (f) => (f.assessment.deploymentJournalDigest = "c".repeat(64)),
  intent: (f) => (f.assessment.intentHash = "c".repeat(64)),
  fullClaim: (f) => (f.assessment.scope = "full-product"),
  substitution: (f) => (f.receipts.acceptance = Buffer.from("{}")),
}))
  test(`reject signed acceptance ${name}`, async () => {
    const f = await fixture(change);
    assert.throws(() => verifySuccessorAcceptance(f));
  });
test("valid signature does not admit stale or fabricated receipt flags", async () => {
  for (const delta of [
    { synthetic: true },
    { mocked: true },
    { environment: "demo" },
    { observedAt: "2020-01-01T00:00:00.000Z" },
    { observationIds: [] },
  ]) {
    const f = await fixture((f) => {
      const r = { ...JSON.parse(f.receipts.acceptance), ...delta };
      f.receipts.acceptance = Buffer.from(canonical(r));
      f.assessment.checks.acceptance.evidenceDigest = sha256(
        f.receipts.acceptance,
      );
    });
    assert.throws(() => verifySuccessorAcceptance(f), /LIVE_RECEIPT/);
  }
  const f = await fixture();
  f.envelope.signature = Buffer.alloc(384).toString("base64");
  assert.throws(() => verifySuccessorAcceptance(f), /SIGNATURE/);
});
test("workflow guard rejects wrong identity/ref/event/stage and same producer", async () => {
  const env = {
    GITHUB_ACTIONS: "true",
    GITHUB_REPOSITORY: policy.repository,
    GITHUB_REPOSITORY_ID: "1403508327",
    GITHUB_REF: "refs/heads/main",
    GITHUB_WORKFLOW_REF: `${policy.repository}/${policy.workflow}@refs/heads/main`,
    GITHUB_EVENT_NAME: "workflow_dispatch",
    RELEASE_STAGE: "release-reviewed-successor",
    GITHUB_SHA: revision,
    GITHUB_RUN_ID: "10",
    GITHUB_RUN_ATTEMPT: "1",
  };
  assert.equal(successorWorkflowContext(env).revision, revision);
  for (const field of Object.keys(env)) {
    assert.throws(
      () => successorWorkflowContext({ ...env, [field]: "invalid" }),
      /TRUSTED_WORKFLOW/,
    );
  }
  await assert.rejects(
    admitSuccessor({ revision, runId: 10 }, "/not-created", env),
    /SEPARATE_PRODUCER/,
  );
});
