import { readFile, lstat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { loadPolicy, validatePolicy } from "./policy.mjs";
import { createKmsEnvelope } from "./kms.mjs";
import { managedSigningRequest } from "./provider.mjs";
import { assert, saveJson, evidenceDir, safeCode } from "./core.mjs";
export function crc32c(bytes) {
  let crc = 0xffffffff;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++)
      crc = (crc >>> 1) ^ (crc & 1 ? 0x82f63b78 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
export async function managedSignature(
  message,
  keyVersion,
  requestPort = managedSigningRequest,
) {
  const digest = createHash("sha256").update(message).digest();
  const result = await requestPort(
    `https://cloudkms.googleapis.com/v1/${keyVersion}:asymmetricSign`,
    {
      method: "POST",
      body: {
        digest: { sha256: digest.toString("base64") },
        digestCrc32c: String(crc32c(digest)),
      },
    },
  );
  assert(
    result.name === keyVersion &&
      result.verifiedDigestCrc32c === true &&
      typeof result.signature === "string",
    "KMS_SIGN_RESPONSE_INVALID",
  );
  const signature = Buffer.from(result.signature, "base64");
  assert(
    Number(result.signatureCrc32c) === crc32c(signature),
    "KMS_SIGNATURE_INTEGRITY_FAILED",
  );
  return result.signature;
}
export async function signManagedFile(
  file,
  policy,
  context,
  signPort = managedSignature,
) {
  validatePolicy(policy);
  assert(
    policy.mode !== "prepare" && policy.provenance.adapter === "kms",
    "MANAGED_SIGNING_NOT_AUTHORIZED",
  );
  const stat = await lstat(file);
  assert(
    stat.isFile() && !stat.isSymbolicLink() && stat.size <= 1024 * 1024,
    "INVALID_SIGNING_SUBJECT",
  );
  const bytes = await readFile(file),
    envelope = await createKmsEnvelope(
      bytes,
      path.basename(file),
      policy,
      context,
      signPort,
    );
  await saveJson(`${file}.signature.json`, envelope);
  return `${file}.signature.json`;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const policy = await loadPolicy();
    assert(
      process.env.GITHUB_ACTIONS === "true" &&
        process.env.GITHUB_WORKFLOW_REF ===
          `${policy.repository}/${policy.workflow}@${policy.ref}` &&
        process.env.GITHUB_REPOSITORY_ID === String(policy.repositoryId),
      "PROTECTED_SIGNING_WORKFLOW_REQUIRED",
    );
    const context = {
      isGithubActions: true,
      repository: process.env.GITHUB_REPOSITORY,
      workflow: policy.workflow,
      ref: process.env.GITHUB_REF,
      revision: process.env.GITHUB_SHA,
      runId: Number(process.env.GITHUB_RUN_ID),
      runAttempt: Number(process.env.GITHUB_RUN_ATTEMPT),
    };
    const group = process.argv[2];
    assert(
      ["bootstrap", "assessment"].includes(group),
      "UNKNOWN_SIGNING_SUBJECT_GROUP",
    );
    if (group === "bootstrap")
      assert(
        process.env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
          process.env.RELEASE_STAGE === "qualify-bootstrap" &&
          process.env.RELEASE_APPROVE_CLOSED_BOOTSTRAP === "true",
        "BOOTSTRAP_SIGNING_APPROVAL_REQUIRED",
      );
    const files =
      group === "bootstrap"
        ? ["admission.json", "assessment.json", "runtime-bindings.json"].map(
            (name) => path.join(evidenceDir(), "bootstrap-proof", name),
          )
        : [path.join(evidenceDir(), "assessment.json")];
    for (const file of files) await signManagedFile(file, policy, context);
    console.log("MANAGED_KEY_RECORDS_SIGNED_NO_PRIVATE_KEY_EXPORTED");
  } catch (error) {
    console.error(safeCode(error));
    process.exitCode = 1;
  }
}
