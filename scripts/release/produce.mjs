import { readFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolicy, policyDigest } from "./policy.mjs";
import {
  preparedAssessment,
  verifySignedRecord,
  admissionFromHandle,
  checkAssessment,
} from "./evidence.mjs";
import { BOOTSTRAP_CHECKS } from "./bootstrap.mjs";
import {
  canonical,
  sha256,
  assert,
  saveJson,
  verifyCandidate,
  evidenceDir,
  safeCode,
} from "./core.mjs";

export function refreshCandidateAssessment(
  prior,
  manifest,
  policy,
  now = Date.now(),
) {
  // Candidate-specific prior evidence may be packaged into a current-run signed artifact;
  // its original observation time must not be refreshed to hide stale qualification.
  assert(prior.policyHash === policyDigest(policy), "PRODUCER_POLICY_MISMATCH");
  checkAssessment(prior, manifest, policyDigest(policy), now);
  return structuredClone(prior);
}
export function prepareProof(manifest, policy, now = Date.now()) {
  const record = preparedAssessment(manifest, policyDigest(policy), now);
  record.qualificationTarget = {
    project: policy.project,
    environment: "production-only",
  };
  if (policy.mode === "bootstrap") {
    record.phase = "bootstrap-predeploy";
    record.activation = "closed";
    record.predeployChecks = Object.fromEntries(
      Object.entries(BOOTSTRAP_CHECKS).map(([key, level]) => [
        key,
        { status: "NOT_RUN", level, evidenceDigest: null },
      ]),
    );
  }
  return record;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const policy = await loadPolicy(),
      manifest = await verifyCandidate();
    let record;
    if (policy.mode === "prepare") record = prepareProof(manifest, policy);
    else {
      assert(
        process.env.RELEASE_ASSESSMENT_FILE,
        "SIGNED_QUALIFICATION_INPUT_REQUIRED",
      );
      const handle = await verifySignedRecord(
        process.env.RELEASE_ASSESSMENT_FILE,
        policy,
        manifest.revision,
      );
      record = refreshCandidateAssessment(
        admissionFromHandle(handle),
        manifest,
        policy,
      );
    }
    await saveJson(path.join(evidenceDir(), "assessment.json"), record);
    if (policy.mode !== "prepare") {
      await copyFile(
        process.env.RELEASE_ADMISSION_FILE,
        path.join(evidenceDir(), "admission.json"),
      );
      if (policy.provenance.adapter === "kms") {
        await copyFile(
          `${process.env.RELEASE_ADMISSION_FILE}.signature.json`,
          path.join(evidenceDir(), "admission.json.signature.json"),
        );
        await copyFile(
          `${process.env.RELEASE_RUNTIME_BINDINGS_FILE}.signature.json`,
          path.join(evidenceDir(), "runtime-bindings.json.signature.json"),
        );
      }
      await copyFile(
        process.env.RELEASE_RUNTIME_BINDINGS_FILE,
        path.join(evidenceDir(), "runtime-bindings.json"),
      );
    }
    await saveJson(path.join(evidenceDir(), "assessment-subject.json"), {
      project: manifest.project,
      revision: manifest.revision,
      payloadHash: manifest.payloadHash,
      assessmentDigest: sha256(canonical(record)),
      phase: record.phase,
    });
    console.log(
      policy.mode === "prepare"
        ? "PREPARATION_PROOF_NOT_QUALIFIED"
        : "VERIFIED_QUALIFICATION_PROOF_PACKAGED",
    );
  } catch (error) {
    console.error(safeCode(error));
    process.exitCode = 1;
  }
}
