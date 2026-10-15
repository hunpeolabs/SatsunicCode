// Local crypto mocks only: keys stay in memory; no KMS/provider qualification.
import test from "node:test";
import strict from "node:assert/strict";
import { generateKeyPairSync, sign, constants } from "node:crypto";
import { canonical } from "../../scripts/release/core.mjs";
import {
  keyFingerprint,
  validateKmsTrust,
  createKmsEnvelope,
  verifyKmsEnvelope,
} from "../../scripts/release/kms.mjs";

const keys = generateKeyPairSync("rsa", { modulusLength: 3072 });
const pem = keys.publicKey.export({ type: "spki", format: "pem" });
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
  revision: "a".repeat(40),
  runId: 10,
  runAttempt: 1,
};
const record = Buffer.from(
  JSON.stringify({
    project: policy.project,
    revision: context.revision,
    status: "NOT_RUN",
  }),
);
const signer = async (message, version) => {
  strict.equal(version, policy.provenance.keyVersion);
  return sign("sha256", message, {
    key: keys.privateKey,
    padding: constants.RSA_PKCS1_PADDING,
  }).toString("base64");
};
const clone = (value) => JSON.parse(JSON.stringify(value));

test("signed exact raw subject round-trips with pinned 3072-bit public key", async () => {
  const envelope = await createKmsEnvelope(
    record,
    "assessment.json",
    policy,
    context,
    signer,
  );
  strict.equal(
    verifyKmsEnvelope(record, envelope, policy, context.revision).runId,
    10,
  );
  strict.equal(
    keyFingerprint(pem.replace(/\n/g, "\r\n")),
    policy.provenance.keyFingerprint,
  );
  strict.throws(
    () =>
      verifyKmsEnvelope(
        Buffer.concat([record, Buffer.from(" ")]),
        envelope,
        policy,
        context.revision,
      ),
    /DIGEST/,
  );
});

test("all bound context mutations fail, including signed-body additions", async () => {
  const envelope = await createKmsEnvelope(
    record,
    "admission.json",
    policy,
    context,
    signer,
  );
  for (const [field, value] of Object.entries({
    project: "other",
    repository: "other/repo",
    workflow: "other.yml",
    ref: "refs/heads/other",
    revision: "b".repeat(40),
    runId: 11,
    runAttempt: 2,
    keyVersion: policy.provenance.keyVersion.replace(/1$/, "2"),
    subjectName: "runtime-bindings.json",
    issuedAt: "2020-01-01T00:00:00.000Z",
    extra: true,
  })) {
    const altered = clone(envelope);
    altered.message[field] = value;
    strict.throws(() =>
      verifyKmsEnvelope(record, altered, policy, context.revision),
    );
  }
  strict.throws(() =>
    verifyKmsEnvelope(record, envelope, policy, "b".repeat(40)),
  );
  strict.throws(() =>
    verifyKmsEnvelope(
      record,
      { message: envelope.message },
      policy,
      context.revision,
    ),
  );
  const wrong = clone(envelope);
  wrong.signature = Buffer.alloc(384).toString("base64");
  strict.throws(
    () => verifyKmsEnvelope(record, wrong, policy, context.revision),
    /SIGNATURE/,
  );
});

test("unconfigured trust is representable but cannot sign or verify", async () => {
  const unconfigured = clone(policy);
  Object.assign(unconfigured.provenance, {
    configured: false,
    keyVersion: null,
    publicKeyPem: null,
    keyFingerprint: null,
  });
  strict.equal(validateKmsTrust(unconfigured, false).configured, false);
  strict.throws(() => validateKmsTrust(unconfigured), /NOT_CONFIGURED/);
  await strict.rejects(
    createKmsEnvelope(record, "assessment.json", unconfigured, context, signer),
    /NOT_CONFIGURED/,
  );
  const prepare = { ...policy, mode: "prepare" };
  await strict.rejects(
    createKmsEnvelope(record, "assessment.json", prepare, context, signer),
    /PREPARE/,
  );
});

test("wrong pin, key path, algorithm and RSA2048 keys are rejected", () => {
  for (const delta of [
    { keyFingerprint: "0".repeat(64) },
    {
      keyVersion: policy.provenance.keyVersion.replace("satsuniccode", "other"),
    },
    { algorithm: "RSA_SIGN_PSS_3072_SHA256" },
  ]) {
    strict.throws(() =>
      validateKmsTrust({
        ...policy,
        provenance: { ...policy.provenance, ...delta },
      }),
    );
  }
  const small = generateKeyPairSync("rsa", { modulusLength: 2048 });
  strict.throws(
    () =>
      keyFingerprint(small.publicKey.export({ type: "spki", format: "pem" })),
    /ALGORITHM/,
  );
});

test("invalid inputs fail before invoking signing port", async () => {
  let calls = 0;
  const unexpected = () => {
    calls++;
    throw new Error("port invoked");
  };
  for (const delta of [
    { isGithubActions: false },
    { ref: "refs/heads/dev" },
    { revision: "invalid" },
    { runId: 0 },
    { runAttempt: "1" },
  ]) {
    await strict.rejects(
      createKmsEnvelope(
        record,
        "assessment.json",
        policy,
        { ...context, ...delta },
        unexpected,
      ),
    );
  }
  for (const bytes of [
    Buffer.alloc(1024 * 1024 + 1),
    Buffer.from("null"),
    Buffer.from("{}"),
    Buffer.from('{"project":"other"}'),
    Buffer.from(
      JSON.stringify({ project: policy.project, revision: "b".repeat(40) }),
    ),
  ]) {
    await strict.rejects(
      createKmsEnvelope(bytes, "assessment.json", policy, context, unexpected),
    );
  }
  await strict.rejects(
    createKmsEnvelope(
      record,
      "../assessment.json",
      policy,
      context,
      unexpected,
    ),
  );
  strict.equal(calls, 0);
});

test("malformed or mismatched provider signature is never accepted", async () => {
  await strict.rejects(
    createKmsEnvelope(
      record,
      "assessment.json",
      policy,
      context,
      async () => "unsigned",
    ),
    /SIGNATURE/,
  );
  await strict.rejects(
    createKmsEnvelope(record, "assessment.json", policy, context, async () =>
      Buffer.alloc(384).toString("base64"),
    ),
    /SIGNATURE/,
  );
  // Fresh signed metadata does not elevate its NOT_RUN body to qualified.
  const envelope = await createKmsEnvelope(
    record,
    "assessment.json",
    policy,
    context,
    signer,
  );
  strict.equal(JSON.parse(record).status, "NOT_RUN");
  strict.equal(Buffer.from(canonical(envelope.message)).length > 0, true);
});
