import { fileURLToPath } from "node:url";
import path from "node:path";
import { loadPolicy, policyDigest } from "./policy.mjs";
import {
  candidateDir,
  evidenceDir,
  saveJson,
  verifyCandidate,
} from "./core.mjs";
import { preparedAssessment } from "./evidence.mjs";

// This command is a prerequisites report, never a credential reader or paid runner.
export async function qualificationReport(manifest, policy) {
  const report = preparedAssessment(manifest, policyDigest(policy));
  report.mode = policy.mode;
  report.qualificationTarget = {
    environment: "production-only",
    project: policy.project,
  };
  report.blockers = [
    "PROVIDER_QUALIFICATION_NOT_RUN",
    "AUTHENTICATED_ACCEPTANCE_NOT_RUN",
    "RESTORE_ROLLBACK_DRILL_NOT_RUN",
  ];
  if (policy.qualification.project !== policy.project)
    report.blockers.push("PRODUCTION_ONLY_QUALIFICATION_REQUIRED");
  report.deferredCapabilities = [...policy.deferredCapabilities];
  if (!policy.qualification.budgetApproved)
    report.blockers.push("QUALIFICATION_BUDGET_REQUIRED");
  if (
    policy.provenance.adapter === "github" &&
    !policy.provenance.entitlementVerified
  )
    report.blockers.push("PROVENANCE_ENTITLEMENT_REQUIRED");
  if (policy.provenance.adapter === "kms" && !policy.provenance.configured)
    report.blockers.push("KMS_TRUST_NOT_CONFIGURED");
  return report;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const manifest = await verifyCandidate(candidateDir()),
      policy = await loadPolicy();
    await saveJson(
      path.join(evidenceDir(), "qualification.json"),
      await qualificationReport(manifest, policy),
    );
    console.log("PREPARED_QUALIFICATION_BLOCKERS_RECORDED_NO_PROVIDER_CALLS");
  } catch {
    console.error("QUALIFICATION_REPORT_FAILED");
    process.exitCode = 1;
  }
}
