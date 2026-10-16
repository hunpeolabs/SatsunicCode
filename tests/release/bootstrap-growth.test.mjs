// Synthetic metadata only. No secret payload or production qualification.
import test from "node:test";
import assert from "node:assert/strict";
import { readBootstrapSecretMetadata } from "../../scripts/release/issue-bootstrap.mjs";
import { validateBootstrapBindings } from "../../scripts/release/bootstrap.mjs";
import { GROWTH_SECRET } from "../../scripts/release/growth-contract.mjs";
const account = "release-runtime@satsuniccode.iam.gserviceaccount.com";
const manifest = {
  functionContractVersion: 1,
  payloadHash: "b".repeat(64),
  functions: [
    {
      id: "submitFeedback",
      platform: "gcfv2",
      secrets: [GROWTH_SECRET],
      runtime: {
        serviceAccount: account,
        minInstances: 0,
        maxInstances: 2,
        concurrency: 2,
      },
    },
  ],
};
const pins = { [GROWTH_SECRET]: "1" };
const version = {
  name: `projects/satsuniccode/secrets/${GROWTH_SECRET}/versions/1`,
  state: "ENABLED",
};
const policy = {
  bindings: [
    {
      role: "roles/secretmanager.secretAccessor",
      members: [`serviceAccount:${account}`],
    },
  ],
};
const bindings = () => ({
  schemaVersion: 2,
  phase: "bootstrap-predeploy",
  project: "satsuniccode",
  payloadHash: manifest.payloadHash,
  issuedAt: new Date(Date.now() - 1000).toISOString(),
  expiresAt: new Date(Date.now() + 100000).toISOString(),
  runner: null,
  maxPaidCalls: 0,
  credentialAccessApproved: false,
  activation: "closed",
  requiredSecrets: [GROWTH_SECRET],
  secretVersions: pins,
  requiredServices: ["secretmanager.googleapis.com"],
  databaseUrl: "https://satsuniccode-default-rtdb.firebaseio.com",
  storageBucket: "satsuniccode.firebasestorage.app",
  rollbackHostingCompatible: true,
  recovery: {
    strategy: "safe-off-roll-forward",
    approvedBy: "synthetic",
    evidence: "https://example.invalid/approval",
    previousBackend: null,
  },
});
test("bootstrap admits only exact numeric candidate secret bindings", () => {
  assert.equal(
    validateBootstrapBindings(bindings(), manifest).secretVersions[
      GROWTH_SECRET
    ],
    "1",
  );
  for (const patch of [
    { requiredSecrets: [] },
    { requiredSecrets: ["OTHER"] },
    { secretVersions: {} },
    { secretVersions: { [GROWTH_SECRET]: "latest" } },
    { secretVersions: { ...pins, OTHER: "1" } },
  ])
    assert.throws(() =>
      validateBootstrapBindings({ ...bindings(), ...patch }, manifest),
    );
  assert.throws(
    () =>
      validateBootstrapBindings(bindings(), {
        ...manifest,
        functionContractVersion: undefined,
      }),
    /SECRET_ACCESS_FORBIDDEN/,
  );
});
test("bootstrap secret proof reads only exact version metadata and secret-level IAM", async () => {
  const urls = [];
  const proof = await readBootstrapSecretMetadata(
    manifest,
    pins,
    async (url) => {
      urls.push(url);
      return url.includes("getIamPolicy") ? policy : version;
    },
  );
  assert.deepEqual(proof, {
    requiredSecrets: [GROWTH_SECRET],
    secretVersions: pins,
  });
  assert.deepEqual(urls, [
    `https://secretmanager.googleapis.com/v1/projects/satsuniccode/secrets/${GROWTH_SECRET}/versions/1`,
    `https://secretmanager.googleapis.com/v1/projects/satsuniccode/secrets/${GROWTH_SECRET}:getIamPolicy?options.requestedPolicyVersion=3`,
  ]);
});
test("bootstrap secret proof rejects drift, disabled versions, missing or conditional IAM and aliases", async () => {
  for (const [v, p] of [
    [{ ...version, state: "DISABLED" }, policy],
    [{ ...version, name: version.name.replace("/1", "/2") }, policy],
    [version, { bindings: [] }],
    [
      version,
      {
        bindings: [
          { ...policy.bindings[0], condition: { expression: "true" } },
        ],
      },
    ],
  ])
    await assert.rejects(
      readBootstrapSecretMetadata(manifest, pins, async (url) =>
        url.includes("getIamPolicy") ? p : v,
      ),
    );
  let calls = 0;
  for (const p of [
    {},
    { [GROWTH_SECRET]: "latest" },
    { [GROWTH_SECRET]: "0" },
    { ...pins, OTHER: "1" },
  ])
    await assert.rejects(
      readBootstrapSecretMetadata(manifest, p, async () => {
        calls++;
      }),
    );
  assert.equal(calls, 0);
});
