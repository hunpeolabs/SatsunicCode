// Synthetic local observations only; these tests do not qualify production.
import test from "node:test";
import strict from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { GoogleAuth } from "google-auth-library";
import { loadPolicy, policyDigest } from "../../scripts/release/policy.mjs";
import { keyFingerprint } from "../../scripts/release/kms.mjs";
import {
  issueBootstrap,
  CLOSED_SERVICES,
  readBootstrapPrerequisites,
} from "../../scripts/release/issue-bootstrap.mjs";
import { request } from "../../scripts/release/provider.mjs";
const policy = await loadPolicy();
const { publicKey } = generateKeyPairSync("rsa", { modulusLength: 3072 });
const publicKeyPem = publicKey.export({ type: "spki", format: "pem" });
policy.mode = "bootstrap";
Object.assign(policy.provenance, {
  configured: true,
  publicKeyPem,
  keyFingerprint: keyFingerprint(publicKeyPem),
  keyVersion:
    "projects/satsuniccode/locations/asia-southeast1/keyRings/production-release/cryptoKeys/readiness/cryptoKeyVersions/1",
});
policy.bootstrap = {
  kind: "github-attestation",
  artifactName: "bootstrap-approved",
  recovery: {
    strategy: "safe-off-roll-forward",
    previousBackend: null,
    approvedBy: "synthetic-local-test",
    evidence: "https://example.invalid/recovery",
    rtoSeconds: 3600,
    rpoSeconds: 300,
  },
};
const manifest = {
  project: policy.project,
  revision: "a".repeat(40),
  payloadHash: "b".repeat(64),
  productionConfigHash: policy.configDigest,
  releasePolicyHash: policyDigest(policy),
  productionSourceHash: "c".repeat(64),
  runnerSourceHash: "d".repeat(64),
  files: [],
};
const context = {
  repository: policy.repository,
  ref: policy.ref,
  event: "workflow_dispatch",
  revision: manifest.revision,
  actorAdmin: true,
  actor: "synthetic-local-test",
  runId: 1,
  runAttempt: 1,
};
const inputs = {
  stage: "qualify-bootstrap",
  approveClosedBootstrap: "true",
  approvedRevision: manifest.revision,
  approvedPayloadHash: manifest.payloadHash,
};
const snapshot = {
  project: policy.project,
  billingEnabled: true,
  googleEnabled: true,
  dataProtectionVerified: true,
  requiredServices: CLOSED_SERVICES,
  functionCount: 0,
  secretValuesRead: 0,
  providerMutations: 0,
  paidCalls: 0,
  databaseUrl: "https://satsuniccode-default-rtdb.firebaseio.com",
  storageBucket: "satsuniccode.firebasestorage.app",
};
const quality = {
  conclusion: "success",
  head_sha: manifest.revision,
  run_attempt: 1,
};
const issue = (observations = snapshot, ctx = context, approval = inputs) =>
  issueBootstrap(
    manifest,
    policy,
    ctx,
    approval,
    observations,
    quality,
    manifest.productionSourceHash,
    true,
  );
test("issuer binds exact manual approval and retains all full acceptance as NOT_RUN", async () => {
  const result = await issue();
  strict.equal(result.admission.payloadHash, manifest.payloadHash);
  strict.ok(
    Object.values(result.assessment.checks).every(
      (row) => row.status === "NOT_RUN",
    ),
  );
  strict.ok(
    Object.values(result.assessment.predeployChecks).every(
      (row) => row.status === "PASSED",
    ),
  );
  await strict.rejects(
    issue(snapshot, { ...context, actorAdmin: false }),
    /EXACT_HUMAN/,
  );
  await strict.rejects(
    issue(snapshot, context, {
      ...inputs,
      approvedPayloadHash: "e".repeat(64),
    }),
    /EXACT_HUMAN/,
  );
});
test("issuer rejects omitted or unsafe provider prerequisites", async () => {
  for (const [key, value] of Object.entries({
    billingEnabled: false,
    googleEnabled: false,
    dataProtectionVerified: false,
    requiredServices: [],
    functionCount: 1,
    secretValuesRead: 1,
    providerMutations: 1,
    paidCalls: 1,
  }))
    await strict.rejects(
      issue({ ...snapshot, [key]: value }),
      /BOOTSTRAP_PROOF_INPUT_REQUIRED/,
    );
});
test("provider metadata requests carry explicit production quota project", async () => {
  const originalToken = GoogleAuth.prototype.getAccessToken,
    originalFetch = globalThis.fetch;
  GoogleAuth.prototype.getAccessToken = async () => "synthetic-local-token";
  globalThis.fetch = async (_url, options) => {
    strict.equal(options.headers["x-goog-user-project"], "satsuniccode");
    strict.equal(options.method, "GET");
    return { ok: true, json: async () => ({ observed: true }) };
  };
  try {
    strict.deepEqual(
      await request(
        "https://firebase.googleapis.com/v1beta1/projects/satsuniccode",
      ),
      { observed: true },
    );
  } finally {
    GoogleAuth.prototype.getAccessToken = originalToken;
    globalThis.fetch = originalFetch;
  }
});

test("modern Firebase default bucket is verified independently of legacy project resources", async () => {
  let bucketProject = "satsuniccode";
  const ports = {
    request: async (url) => {
      if (url.includes("firebase.googleapis.com/"))
        return {
          projectId: policy.project,
          projectNumber: "295420145391",
          state: "ACTIVE",
          resources: {},
        };
      if (url.includes("cloudbilling.googleapis.com/"))
        return { billingEnabled: true };
      if (url.includes("identitytoolkit.googleapis.com/"))
        return { enabled: true };
      if (url.includes("firebasestorage.googleapis.com/"))
        return {
          name: `projects/${bucketProject}/defaultBucket`,
          bucket: {
            name: `projects/${bucketProject}/buckets/satsuniccode.firebasestorage.app`,
          },
        };
      if (url.includes("storage.googleapis.com/"))
        return { projectNumber: "295420145391" };
      if (url.includes("firestore.googleapis.com/"))
        return {
          deleteProtectionState: "DELETE_PROTECTION_ENABLED",
          pointInTimeRecoveryEnablement: "POINT_IN_TIME_RECOVERY_ENABLED",
        };
      throw new Error("UNEXPECTED_TEST_REQUEST");
    },
    listAll: async (_url, key) =>
      key === "services"
        ? CLOSED_SERVICES.map((name) => ({
            config: { name },
            state: "ENABLED",
          }))
        : key === "functions"
          ? []
          : [{ state: "ACTIVE", databaseUrl: snapshot.databaseUrl }],
    currentHosting: async () => "sites/satsuniccode/versions/abcd1234",
    ruleRelease: async () => ({
      rulesetName: "projects/satsuniccode/rulesets/synthetic-test",
    }),
  };
  strict.equal(
    (await readBootstrapPrerequisites(ports)).storageBucket,
    snapshot.storageBucket,
  );
  bucketProject = "other-project";
  await strict.rejects(
    readBootstrapPrerequisites(ports),
    /STORAGE_TARGET_MISMATCH/,
  );
});

test("issuer labels provider authentication failure without raw output", async () => {
  await strict.rejects(
    readBootstrapPrerequisites({
      request: async () => {
        throw Error("PROVIDER_HTTP_401");
      },
    }),
    { message: "RECOVERY_ISSUER_PROJECT_PROVIDER_HTTP_401" },
  );
  await strict.rejects(
    readBootstrapPrerequisites({
      request: async () => {
        throw Error("token=PRIVATE_BODY");
      },
    }),
    { message: "RECOVERY_ISSUER_PROJECT_READ_FAILED" },
  );
});

test("issuer binds version pins to reviewed policy and candidate", async () => {
  const p = structuredClone(policy);
  p.bootstrap.secretVersions = { FEEDCODE_GROWTH_CAPABILITY_KEY: "1" };
  const m = {
    ...manifest,
    releasePolicyHash: policyDigest(p),
    functionContractVersion: 1,
    functions: [
      {
        id: "submitFeedback",
        platform: "gcfv2",
        secrets: ["FEEDCODE_GROWTH_CAPABILITY_KEY"],
        runtime: {
          serviceAccount:
            "release-runtime@satsuniccode.iam.gserviceaccount.com",
          minInstances: 0,
          maxInstances: 2,
          concurrency: 2,
        },
      },
    ],
  };
  const observation = {
    ...snapshot,
    requiredSecrets: ["FEEDCODE_GROWTH_CAPABILITY_KEY"],
    secretVersions: p.bootstrap.secretVersions,
  };
  const call = (s) =>
    issueBootstrap(
      m,
      p,
      context,
      inputs,
      s,
      quality,
      m.productionSourceHash,
      true,
    );
  const result = await call(observation);
  strict.deepEqual(result.bindings.secretVersions, p.bootstrap.secretVersions);
  await strict.rejects(
    call({
      ...observation,
      secretVersions: { FEEDCODE_GROWTH_CAPABILITY_KEY: "2" },
    }),
    /BOOTSTRAP_SECRET_POLICY_MISMATCH/,
  );
  await strict.rejects(
    call({ ...observation, requiredSecrets: [] }),
    /SECRET_INVENTORY/,
  );
});
