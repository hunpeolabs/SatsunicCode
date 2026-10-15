import { readFile, copyFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadPolicy, policyDigest } from "./policy.mjs";
import {
  verifySignedRecord,
  admissionFromHandle,
  checkAssessment,
} from "./evidence.mjs";
import {
  assert,
  canonical,
  sha256,
  saveJson,
  evidenceDir,
  verifyCandidate,
} from "./core.mjs";

export function validatePostdeployAssessment(
  assessment,
  manifest,
  policyHash,
  journal,
  now = Date.now(),
) {
  assert(
    assessment.phase === "production-acceptance",
    "POSTDEPLOY_ACCEPTANCE_REQUIRED",
  );
  checkAssessment(assessment, manifest, policyHash, now);
  assert(
    journal.status === "SMOKE_PASSED_PENDING_ACCEPTANCE" &&
      journal.project === manifest.project &&
      journal.revision === manifest.revision &&
      journal.candidate === manifest.payloadHash,
    "POSTDEPLOY_JOURNAL_BINDING_REQUIRED",
  );
  assert(
    assessment.deploymentJournalDigest === sha256(canonical(journal)) &&
      Number.isFinite(Date.parse(journal.deployedAt)) &&
      Date.parse(assessment.issuedAt) >= Date.parse(journal.deployedAt),
    "POSTDEPLOY_EVIDENCE_BINDING_REQUIRED",
  );
  return assessment;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const policy = await loadPolicy();
    assert(
      policy.mode === "automatic",
      "BOOTSTRAP_CANNOT_PUBLISH_FULL_RELEASE",
    );
    const manifest = await verifyCandidate(),
      directory = evidenceDir(),
      journal = JSON.parse(
        await readFile(path.join(directory, "journal.json"), "utf8"),
      );
    assert(
      process.env.RELEASE_POSTDEPLOY_ASSESSMENT_FILE,
      "POSTDEPLOY_SIGNED_EVIDENCE_REQUIRED",
    );
    const handle = await verifySignedRecord(
      process.env.RELEASE_POSTDEPLOY_ASSESSMENT_FILE,
      policy,
      manifest.revision,
    );
    const assessment = validatePostdeployAssessment(
      admissionFromHandle(handle),
      manifest,
      policyDigest(policy),
      journal,
    );
    await saveJson(path.join(directory, "acceptance-journal.json"), journal);
    const acceptedFile = path.join(directory, "postdeploy-assessment.json");
    if (
      path.resolve(process.env.RELEASE_POSTDEPLOY_ASSESSMENT_FILE) !==
      path.resolve(acceptedFile)
    )
      await copyFile(
        process.env.RELEASE_POSTDEPLOY_ASSESSMENT_FILE,
        acceptedFile,
      );
    if (
      policy.provenance.adapter === "kms" &&
      path.resolve(
        `${process.env.RELEASE_POSTDEPLOY_ASSESSMENT_FILE}.signature.json`,
      ) !== path.resolve(`${acceptedFile}.signature.json`)
    )
      await copyFile(
        `${process.env.RELEASE_POSTDEPLOY_ASSESSMENT_FILE}.signature.json`,
        `${acceptedFile}.signature.json`,
      );
    journal.status = "VERIFIED";
    journal.acceptanceDigest = sha256(canonical(assessment));
    await saveJson(path.join(directory, "journal.json"), journal);
    await saveJson(path.join(directory, "verification.json"), {
      status: "VERIFIED",
      project: manifest.project,
      revision: manifest.revision,
      payloadHash: manifest.payloadHash,
      acceptanceDigest: journal.acceptanceDigest,
      authenticatedAcceptance: "POSTDEPLOY_SIGNED_VERIFIED",
    });
    console.log("FULL_PRODUCTION_ACCEPTANCE_VERIFIED");
  } catch {
    console.error("FULL_PRODUCTION_ACCEPTANCE_NOT_READY");
    process.exitCode = 1;
  }
}
