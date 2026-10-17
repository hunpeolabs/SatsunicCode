import { createPublicKey, constants, verify } from "node:crypto";
import { assert, canonical, sha256 } from "./core.mjs";

const KEY =
  /^projects\/satsuniccode\/locations\/asia-southeast1\/keyRings\/production-release\/cryptoKeys\/readiness\/cryptoKeyVersions\/[1-9]\d*$/;
const REVISION = /^[a-f0-9]{40}$/;
const SUBJECTS = new Set([
  "admission.json",
  "assessment.json",
  "runtime-bindings.json",
  "postdeploy-assessment.json",
  "component-intent.json",
  "public-app-intent.json",
  "successor-intent.json",
  "successor-acceptance.json",
  "successor-observation.json",
]);
const MESSAGE_KEYS = [
  "schemaVersion",
  "project",
  "repository",
  "workflow",
  "ref",
  "revision",
  "runId",
  "runAttempt",
  "keyVersion",
  "subjectDigest",
  "subjectName",
  "issuedAt",
];

function publicKey(pem) {
  assert(
    typeof pem === "string" &&
      pem.length < 16384 &&
      /^-----BEGIN PUBLIC KEY-----\r?\n[A-Za-z0-9+/=\r\n]+-----END PUBLIC KEY-----\r?\n?$/.test(
        pem,
      ),
    "KMS_PUBLIC_KEY_INVALID",
  );
  let key;
  try {
    key = createPublicKey(pem);
  } catch {
    throw new Error("KMS_PUBLIC_KEY_INVALID");
  }
  assert(
    key.asymmetricKeyType === "rsa" &&
      key.asymmetricKeyDetails?.modulusLength === 3072,
    "KMS_KEY_ALGORITHM_INVALID",
  );
  return key;
}

export function keyFingerprint(publicKeyPem) {
  return sha256(
    publicKey(publicKeyPem).export({ type: "spki", format: "der" }),
  );
}

export function validateKmsTrust(policy, requireConfigured = true) {
  const trust = policy?.provenance;
  assert(
    policy?.project === "satsuniccode" &&
      policy.repository === "phamhungptithcm/SatsunicCode" &&
      policy.workflow === ".github/workflows/release.yml" &&
      policy.ref === "refs/heads/main",
    "KMS_POLICY_CONTEXT_INVALID",
  );
  assert(
    trust?.adapter === "kms" &&
      trust.algorithm === "RSA_SIGN_PKCS1_3072_SHA256",
    "KMS_TRUST_INVALID",
  );
  assert(typeof trust.configured === "boolean", "KMS_CONFIGURATION_INVALID");
  if (!requireConfigured && trust.configured === false) {
    assert(
      trust.keyVersion == null &&
        trust.publicKeyPem == null &&
        trust.keyFingerprint == null,
      "KMS_UNCONFIGURED_PIN_INVALID",
    );
    return trust;
  }
  assert(trust.configured === true, "KMS_NOT_CONFIGURED");
  assert(
    typeof trust.keyVersion === "string" && KEY.test(trust.keyVersion),
    "KMS_KEY_VERSION_INVALID",
  );
  assert(
    typeof trust.keyFingerprint === "string" &&
      /^[a-f0-9]{64}$/.test(trust.keyFingerprint) &&
      keyFingerprint(trust.publicKeyPem) === trust.keyFingerprint,
    "KMS_KEY_PIN_MISMATCH",
  );
  return trust;
}

function bytesAndRecord(input, policy, revision) {
  assert(
    Buffer.isBuffer(input) ||
      input instanceof Uint8Array ||
      typeof input === "string",
    "KMS_RECORD_INVALID",
  );
  const bytes = Buffer.from(input);
  assert(
    bytes.length > 0 && bytes.length <= 1024 * 1024,
    "KMS_RECORD_SIZE_INVALID",
  );
  let record;
  try {
    record = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new Error("KMS_RECORD_INVALID");
  }
  assert(
    record &&
      typeof record === "object" &&
      !Array.isArray(record) &&
      record.project === policy.project,
    "KMS_RECORD_PROJECT_INVALID",
  );
  assert(
    record.revision === undefined || record.revision === revision,
    "KMS_RECORD_REVISION_INVALID",
  );
  return bytes;
}

function checkMessage(message, policy, revision) {
  assert(
    message &&
      typeof message === "object" &&
      !Array.isArray(message) &&
      canonical(Object.keys(message).sort()) ===
        canonical([...MESSAGE_KEYS].sort()),
    "KMS_MESSAGE_INVALID",
  );
  assert(
    message.schemaVersion === 1 &&
      message.project === policy.project &&
      message.repository === policy.repository &&
      message.workflow === policy.workflow &&
      message.ref === policy.ref &&
      message.revision === revision &&
      message.keyVersion === policy.provenance.keyVersion,
    "KMS_MESSAGE_CONTEXT_INVALID",
  );
  assert(
    Number.isSafeInteger(message.runId) &&
      message.runId > 0 &&
      Number.isSafeInteger(message.runAttempt) &&
      message.runAttempt > 0,
    "KMS_RUN_CONTEXT_INVALID",
  );
  assert(
    SUBJECTS.has(message.subjectName) &&
      /^[a-f0-9]{64}$/.test(message.subjectDigest),
    "KMS_SUBJECT_INVALID",
  );
  const issued = Date.parse(message.issuedAt);
  assert(
    typeof message.issuedAt === "string" &&
      Number.isFinite(issued) &&
      new Date(issued).toISOString() === message.issuedAt &&
      issued <= Date.now(),
    "KMS_ISSUED_AT_INVALID",
  );
}

function checkSignature(signature) {
  assert(
    typeof signature === "string" && /^[A-Za-z0-9+/]+={0,2}$/.test(signature),
    "KMS_SIGNATURE_INVALID",
  );
  const bytes = Buffer.from(signature, "base64");
  assert(
    bytes.length === 384 && bytes.toString("base64") === signature,
    "KMS_SIGNATURE_INVALID",
  );
  return bytes;
}

export async function createKmsEnvelope(
  recordBytes,
  filename,
  policy,
  context,
  signPort,
) {
  validateKmsTrust(policy);
  assert(
    policy.mode === "bootstrap" || policy.mode === "automatic",
    "KMS_PREPARE_CANNOT_SIGN",
  );
  assert(
    context?.isGithubActions === true &&
      context.repository === policy.repository &&
      context.workflow === policy.workflow &&
      context.ref === policy.ref &&
      REVISION.test(context.revision),
    "KMS_SIGN_CONTEXT_INVALID",
  );
  const bytes = bytesAndRecord(recordBytes, policy, context.revision);
  const message = {
    schemaVersion: 1,
    project: policy.project,
    repository: policy.repository,
    workflow: policy.workflow,
    ref: policy.ref,
    revision: context.revision,
    runId: context.runId,
    runAttempt: context.runAttempt,
    keyVersion: policy.provenance.keyVersion,
    subjectDigest: sha256(bytes),
    subjectName: filename,
    issuedAt: new Date().toISOString(),
  };
  checkMessage(message, policy, context.revision);
  assert(typeof signPort === "function", "KMS_SIGN_PORT_REQUIRED");
  const signature = await signPort(
    Buffer.from(canonical(message)),
    message.keyVersion,
  );
  const envelope = { message, signature };
  verifyKmsEnvelope(bytes, envelope, policy, context.revision);
  return envelope;
}

export function verifyKmsEnvelope(
  recordBytes,
  envelope,
  policy,
  expectedRevision,
) {
  validateKmsTrust(policy);
  assert(
    typeof expectedRevision === "string" && REVISION.test(expectedRevision),
    "KMS_EXPECTED_REVISION_INVALID",
  );
  assert(
    envelope &&
      canonical(Object.keys(envelope).sort()) ===
        canonical(["message", "signature"]),
    "KMS_ENVELOPE_INVALID",
  );
  checkMessage(envelope.message, policy, expectedRevision);
  const bytes = bytesAndRecord(recordBytes, policy, expectedRevision);
  assert(
    envelope.message.subjectDigest === sha256(bytes),
    "KMS_SUBJECT_DIGEST_MISMATCH",
  );
  const signature = checkSignature(envelope.signature);
  assert(
    verify(
      "sha256",
      Buffer.from(canonical(envelope.message)),
      {
        key: publicKey(policy.provenance.publicKeyPem),
        padding: constants.RSA_PKCS1_PADDING,
      },
      signature,
    ),
    "KMS_SIGNATURE_MISMATCH",
  );
  return envelope.message;
}
