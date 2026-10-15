import { readFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { assert, sha256, canonical, REQUIRED_CHECKS } from "./core.mjs";

import path from "node:path";
import { verifyKmsEnvelope } from "./kms.mjs";
import { checkBootstrapAssessment } from "./bootstrap.mjs";

const execute = promisify(execFile),
  handles = new WeakMap();
export const PREDICATE =
  "https://hunpeolabs.com/attestations/release-readiness/v2";
export function admissionFromHandle(handle) {
  const value = handles.get(handle);
  assert(value, "CRYPTOGRAPHIC_ADMISSION_REQUIRED");
  return structuredClone(value);
}
export function checkAssessment(
  assessment,
  manifest,
  policyHash,
  now = Date.now(),
) {
  assert(
    assessment?.schemaVersion === 2 &&
      assessment.project === manifest.project &&
      assessment.revision === manifest.revision &&
      assessment.payloadHash === manifest.payloadHash &&
      assessment.policyHash === policyHash &&
      assessment.productionConfigHash === manifest.productionConfigHash &&
      assessment.productionSourceHash === manifest.productionSourceHash &&
      assessment.runnerSourceHash === manifest.runnerSourceHash,
    "ASSESSMENT_BINDING_MISMATCH",
  );
  assert(
    Date.parse(assessment.issuedAt) <= now &&
      Date.parse(assessment.expiresAt) > now &&
      Date.parse(assessment.expiresAt) - Date.parse(assessment.issuedAt) <=
        86400000,
    "ASSESSMENT_NOT_FRESH",
  );
  assert(
    assessment.synthetic === false && assessment.mocked === false,
    "SYNTHETIC_ASSESSMENT_FORBIDDEN",
  );
  if (assessment.phase === "bootstrap-predeploy")
    return checkBootstrapAssessment(assessment);
  assert(
    assessment.phase === "production-acceptance",
    "PRODUCTION_ACCEPTANCE_PHASE_REQUIRED",
  );
  for (const name of REQUIRED_CHECKS) {
    const row = assessment.checks?.[name];
    assert(
      row?.status === "PASSED" &&
        ["provider", "production"].includes(row.level) &&
        /^[a-f0-9]{64}$/.test(row.evidenceDigest ?? ""),
      `ASSESSMENT_${name.toUpperCase()}_MISSING`,
    );
  }
  assert(
    assessment.synthetic === false && assessment.mocked === false,
    "SYNTHETIC_ASSESSMENT_FORBIDDEN",
  );
  return assessment;
}
export async function verifySignedRecord(
  file,
  policy,
  expectedRevision,
  run = execute,
) {
  assert(
    /^[a-f0-9]{40}$/.test(expectedRevision),
    "INVALID_PROVENANCE_REVISION",
  );
  const bytes = await readFile(file);
  assert(bytes.length <= 1024 * 1024, "PROVENANCE_RECORD_TOO_LARGE");
  const record = JSON.parse(bytes.toString("utf8"));
  if (policy.provenance.adapter === "kms") {
    const envelope = JSON.parse(
      await readFile(`${file}.signature.json`, "utf8"),
    );
    const message = verifyKmsEnvelope(
      bytes,
      envelope,
      policy,
      expectedRevision,
    );
    assert(
      message.subjectName === path.basename(file),
      "KMS_SUBJECT_NAME_MISMATCH",
    );
    assert(
      record.revision === expectedRevision &&
        record.project === policy.project &&
        typeof record.policyHash === "string",
      "SIGNED_RECORD_BINDING_MISMATCH",
    );
    const handle = Object.freeze({});
    handles.set(handle, JSON.parse(canonical(record)));
    return handle;
  }
  assert(
    policy.provenance.adapter === "github" &&
      policy.provenance.entitlementVerified === true,
    "PROVENANCE_ENTITLEMENT_REQUIRED",
  );
  const { stdout } = await run(
    "gh",
    [
      "attestation",
      "verify",
      file,
      "--repo",
      policy.repository,
      "--signer-workflow",
      `${policy.repository}/${policy.workflow}`,
      "--source-digest",
      expectedRevision,
      "--source-ref",
      policy.ref,
      "--cert-oidc-issuer",
      policy.provenance.issuer,
      "--predicate-type",
      PREDICATE,
      "--deny-self-hosted-runners",
      "--format",
      "json",
    ],
    { encoding: "utf8", timeout: 30000, maxBuffer: 1024 * 1024 },
  );
  let results;
  try {
    results = JSON.parse(stdout);
  } catch {
    throw new Error("INVALID_ATTESTATION_RESULT");
  }
  assert(
    Array.isArray(results) &&
      results.some(
        (row) =>
          row.verificationResult?.statement?.predicateType === PREDICATE &&
          row.verificationResult.statement.subject?.some(
            (subject) => subject.digest?.sha256 === sha256(bytes),
          ),
      ),
    "ATTESTATION_SUBJECT_MISMATCH",
  );
  assert(
    record.revision === expectedRevision &&
      record.project === policy.project &&
      typeof record.policyHash === "string",
    "SIGNED_RECORD_BINDING_MISMATCH",
  );
  const handle = Object.freeze({});
  handles.set(handle, JSON.parse(canonical(record)));
  return handle;
}
export function preparedAssessment(manifest, policyHash, now = Date.now()) {
  return {
    schemaVersion: 2,
    project: manifest.project,
    revision: manifest.revision,
    payloadHash: manifest.payloadHash,
    policyHash,
    productionConfigHash: manifest.productionConfigHash,
    productionSourceHash: manifest.productionSourceHash,
    runnerSourceHash: manifest.runnerSourceHash,
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 3600000).toISOString(),
    synthetic: false,
    mocked: false,
    status: "PREPARED_NOT_QUALIFIED",
    phase: "prepare",
    checks: Object.fromEntries(
      REQUIRED_CHECKS.map((name) => [
        name,
        { status: "NOT_RUN", level: "unverified", evidenceDigest: null },
      ]),
    ),
  };
}
