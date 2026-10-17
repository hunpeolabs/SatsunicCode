import activation from "./function-environment.cjs";
import { readFile, appendFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { validateKmsTrust } from "./kms.mjs";
import { admissionFromHandle } from "./evidence.mjs";
import {
  assert,
  canonical,
  REQUIRED_CHECKS,
  PROJECT,
  sha256,
  safeCode,
} from "./core.mjs";

export const policyDigest = (policy) => sha256(canonical(policy));
export function validatePolicy(policy) {
  activation.validateDsaRuntimePolicy(policy);
  if (policy?.scopedActivation) {
    activation.validateScopedActivation(policy.scopedActivation);
    assert(policy.mode !== "prepare", "PREPARE_ACTIVATION_FORBIDDEN");
  }
  assert(
    policy?.schemaVersion === 2 &&
      policy.project === PROJECT &&
      policy.repository === "phamhungptithcm/SatsunicCode",
    "INVALID_RELEASE_POLICY",
  );
  assert(
    ["prepare", "bootstrap", "automatic"].includes(policy.mode),
    "INVALID_RELEASE_MODE",
  );
  assert(
    /^[a-z0-9-]{1,80}$/.test(policy.policyVersion ?? "") &&
      /^[a-f0-9]{64}$/.test(policy.configDigest ?? ""),
    "INVALID_POLICY_VERSION",
  );
  assert(
    policy.ref === "refs/heads/main" &&
      policy.workflow === ".github/workflows/release.yml",
    "UNTRUSTED_RELEASE_PATH",
  );
  assert(
    ["github", "kms"].includes(policy.provenance?.adapter) &&
      policy.provenance.issuer ===
        "https://token.actions.githubusercontent.com" &&
      policy.provenance.predicateType ===
        "https://hunpeolabs.com/attestations/release-readiness/v2",
    "UNTRUSTED_PROVENANCE_POLICY",
  );
  assert(
    canonical(policy.deferredCapabilities) === canonical(["gemini"]),
    "CURRENT_PHASE_SCOPE_REQUIRED",
  );
  assert(
    Array.isArray(policy.requiredChecks) &&
      canonical([...policy.requiredChecks].sort()) ===
        canonical([...REQUIRED_CHECKS].sort()),
    "INCOMPLETE_REQUIRED_CHECKS",
  );
  assert(
    policy.qualification &&
      Number.isSafeInteger(policy.qualification.maxPaidCalls) &&
      policy.qualification.maxPaidCalls >= 0,
    "INVALID_QUALIFICATION_POLICY",
  );
  assert(
    policy.qualification.project === policy.project &&
      policy.qualification.environment === "production-only",
    "PRODUCTION_ONLY_QUALIFICATION_REQUIRED",
  );
  if (policy.provenance.adapter === "kms")
    validateKmsTrust(policy, policy.mode !== "prepare");
  if (policy.mode === "prepare") {
    assert(
      policy.bootstrap === null &&
        policy.baseline === null &&
        policy.qualification.maxPaidCalls === 0 &&
        policy.qualification.providerMutationApproved === false &&
        policy.qualification.credentialAccessApproved === false &&
        policy.qualification.budgetApproved === false,
      "PREPARE_CANNOT_AUTHORIZE_EFFECTS",
    );
  } else {
    assert(
      policy.provenance.adapter === "kms" ||
        policy.provenance.entitlementVerified === true,
      "PROVENANCE_ENTITLEMENT_REQUIRED",
    );
    if (policy.mode === "bootstrap")
      assert(
        policy.qualification.maxPaidCalls === 0 &&
          policy.qualification.credentialAccessApproved === false,
        "BOOTSTRAP_EFFECTS_FORBIDDEN",
      );
    const reference =
      policy.mode === "bootstrap" ? policy.bootstrap : policy.baseline;
    assert(
      reference?.kind === "github-attestation" &&
        /^[a-z0-9-]{1,80}$/.test(reference.artifactName ?? ""),
      "SIGNED_RELEASE_ADMISSION_REQUIRED",
    );
    assert(
      !["runId", "artifactId", "revision"].some((key) => key in reference),
      "PROOF_SELECTOR_MUST_NOT_CHANGE_POLICY",
    );
  }
  return policy;
}
export async function loadPolicy(root = process.cwd()) {
  return validatePolicy(
    JSON.parse(
      await readFile(path.join(root, "config/release-policy.json"), "utf8"),
    ),
  );
}
export function authorizePolicy(
  policy,
  manifest,
  verifiedAdmission,
  now = Date.now(),
) {
  validatePolicy(policy);
  assert(
    policy.configDigest === manifest.productionConfigHash,
    "POLICY_CONFIG_MISMATCH",
  );
  if (policy.mode === "prepare")
    return { allowed: false, mode: "prepare", reason: "PREPARATION_ONLY" };
  // Only the evidence verifier can issue this unforgeable process-local handle.
  const receipt = admissionFromHandle(verifiedAdmission);
  assert(
    receipt.policyHash === policyDigest(policy) &&
      receipt.project === manifest.project,
    "ADMISSION_BINDING_MISMATCH",
  );
  assert(
    Date.parse(receipt.issuedAt) <= now &&
      Date.parse(receipt.expiresAt) > now &&
      Date.parse(receipt.expiresAt) - Date.parse(receipt.issuedAt) <= 86400000,
    "ADMISSION_NOT_FRESH",
  );
  assert(
    receipt.scope?.project === policy.project &&
      receipt.scope.productionConfigHash === manifest.productionConfigHash &&
      receipt.scope.productionSourceHash === manifest.productionSourceHash &&
      receipt.scope.runnerSourceHash === manifest.runnerSourceHash &&
      /^[a-f0-9]{64}$/.test(receipt.scope.runtimeBindingsDigest ?? ""),
    "ADMISSION_SCOPE_MISMATCH",
  );
  assert(
    canonical(receipt.scope.components) ===
      canonical([
        "indexes",
        "firestore-rules",
        "storage-rules",
        "database-rules",
        "functions",
        "hosting",
      ]),
    "ADMISSION_COMPONENT_SCOPE_REQUIRED",
  );
  assert(
    receipt.scope.providerMutationApproved === true &&
      receipt.scope.credentialAccessApproved ===
        (policy.mode === "automatic") &&
      receipt.scope.budgetApproved === true &&
      receipt.scope.maxPaidCalls === policy.qualification.maxPaidCalls &&
      policy.qualification.providerMutationApproved === true &&
      policy.qualification.credentialAccessApproved ===
        (policy.mode === "automatic") &&
      policy.qualification.budgetApproved === true,
    "ADMISSION_AUTHORITY_REQUIRED",
  );
  if (policy.mode === "bootstrap")
    assert(
      receipt.kind === "bootstrap" &&
        receipt.revision === manifest.revision &&
        receipt.payloadHash === manifest.payloadHash,
      "BOOTSTRAP_CANDIDATE_MISMATCH",
    );
  else
    assert(
      receipt.kind === "baseline" &&
        receipt.providerReadbackVerified === true &&
        receipt.authenticatedAcceptanceVerified === true,
      "KNOWN_GOOD_BASELINE_REQUIRED",
    );
  return { allowed: true, mode: policy.mode };
}
// The workflow has no trusted postdeploy evidence producer/acquisition yet.
// Reject activation before candidate/deploy work, rather than failing after writes.
// Pure policy validation remains available to verify existing signed records.
export function assertWorkflowSupport(policy) {
  assert(policy.mode !== "automatic", "POSTDEPLOY_ACQUISITION_NOT_CONFIGURED");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const policy = await loadPolicy();
    assertWorkflowSupport(policy);
    if (process.env.GITHUB_OUTPUT)
      await appendFile(
        process.env.GITHUB_OUTPUT,
        `mode=${policy.mode}\nprovenance=${policy.provenance.adapter}\npolicy-hash=${policyDigest(policy)}\n`,
      );
    console.log(`RELEASE_MODE_${policy.mode.toUpperCase()}`);
  } catch (error) {
    console.error(safeCode(error));
    process.exitCode = 1;
  }
}
