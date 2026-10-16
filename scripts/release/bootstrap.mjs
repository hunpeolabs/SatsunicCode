import { validateSecretReadiness } from "./growth-contract.mjs";
import { validateActiveBinding } from "./active-recovery.mjs";
import { validateRecoveryBinding } from "./bootstrap-recovery.mjs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { assert, PROJECT, canonical, REQUIRED_CHECKS } from "./core.mjs";

export const BOOTSTRAP_CHECKS = Object.freeze({
  quality: "ci",
  artifactIntegrity: "source",
  sourceContract: "source",
  providerPrerequisites: "provider",
  recoveryPlan: "approval",
});
export const CLOSED_FLAGS = [
  "STUDIO_ENABLED",
  "COMMUNITY_PROGRESS_ENABLED",
  "LEARNER_PROGRESS_ENABLED",
  "RECAPTCHA_LIVE_ENABLED",
];
export function validateBootstrapBindings(value, manifest, now = Date.now()) {
  assert(
    value?.schemaVersion === 2 &&
      value.phase === "bootstrap-predeploy" &&
      value.project === PROJECT &&
      value.payloadHash === manifest.payloadHash,
    "BOOTSTRAP_BINDING_REQUIRED",
  );
  const issued = Date.parse(value.issuedAt),
    expiry = Date.parse(value.expiresAt);
  assert(
    issued <= now && expiry > now && expiry - issued <= 86400000,
    "BOOTSTRAP_BINDINGS_NOT_FRESH",
  );
  assert(
    value.runner === null &&
      value.maxPaidCalls === 0 &&
      value.credentialAccessApproved === false &&
      value.activation === "closed",
    "BOOTSTRAP_EFFECTS_FORBIDDEN",
  );
  if (manifest.functionContractVersion === 1)
    validateSecretReadiness(value, manifest.functions);
  else
    assert(
      Array.isArray(value.requiredSecrets) &&
        value.requiredSecrets.length === 0 &&
        Object.keys(value.secretVersions ?? {}).length === 0,
      "BOOTSTRAP_SECRET_ACCESS_FORBIDDEN",
    );
  assert(
    Array.isArray(value.requiredServices) &&
      value.requiredServices.length > 0 &&
      value.requiredServices.every((x) =>
        /^[a-z][a-z0-9]+\.googleapis\.com$/.test(x),
      ),
    "INVALID_SERVICE_INVENTORY",
  );
  assert(
    new RegExp(
      `^https://${PROJECT}(?:-default-rtdb)?\\.(?:firebaseio\\.com|[a-z0-9-]+\\.firebasedatabase\\.app)$`,
    ).test(value.databaseUrl),
    "BOOTSTRAP_DATABASE_TARGET_MISMATCH",
  );
  assert(
    [`${PROJECT}.appspot.com`, `${PROJECT}.firebasestorage.app`].includes(
      value.storageBucket,
    ),
    "BOOTSTRAP_STORAGE_TARGET_MISMATCH",
  );
  assert(
    value.rollbackHostingCompatible === true &&
      value.recovery?.strategy === "safe-off-roll-forward" &&
      typeof value.recovery.approvedBy === "string" &&
      value.recovery.approvedBy.trim() &&
      /^https:\/\//.test(value.recovery.evidence ?? "") &&
      value.recovery.previousBackend === null,
    "BOOTSTRAP_RECOVERY_PLAN_REQUIRED",
  );
  if (value.readIdentity !== undefined || value.readOperation !== undefined)
    assert(
      value.readOperation === "GET_ONLY" &&
        value.readIdentity ===
          (value.bootstrapContinuation || value.bootstrapActiveContinuation
            ? "release-deployer@satsuniccode.iam.gserviceaccount.com"
            : "release-qualifier@satsuniccode.iam.gserviceaccount.com"),
      "BOOTSTRAP_READ_IDENTITY_INVALID",
    );
  assert(
    !(value.bootstrapContinuation && value.bootstrapActiveContinuation),
    "BOOTSTRAP_MIXED_RECOVERY_BRANCHES",
  );
  if (value.bootstrapActiveContinuation)
    validateActiveBinding(value.bootstrapActiveContinuation, manifest, now);
  if (value.bootstrapContinuation)
    validateRecoveryBinding(value.bootstrapContinuation, manifest, now);
  return value;
}
export function checkBootstrapAssessment(assessment) {
  assert(
    assessment.phase === "bootstrap-predeploy" &&
      assessment.activation === "closed",
    "BOOTSTRAP_PHASE_REQUIRED",
  );
  for (const [name, level] of Object.entries(BOOTSTRAP_CHECKS)) {
    const row = assessment.predeployChecks?.[name];
    assert(
      row?.status === "PASSED" &&
        row.level === level &&
        /^[a-f0-9]{64}$/.test(row.evidenceDigest ?? ""),
      `BOOTSTRAP_${name.toUpperCase()}_REQUIRED`,
    );
  }
  assert(
    canonical(Object.keys(assessment.checks ?? {}).sort()) ===
      canonical([...REQUIRED_CHECKS].sort()) &&
      Object.values(assessment.checks ?? {}).every(
        (row) => row.status === "NOT_RUN" && row.level === "unverified",
      ),
    "BOOTSTRAP_CANNOT_CLAIM_FULL_ACCEPTANCE",
  );
  return assessment;
}
export async function verifyClosedBootstrapRuntime(root) {
  const entries = (
    await readFile(path.join(root, "runtime/backend.env"), "utf8")
  )
    .trim()
    .split("\n")
    .map((line) => line.split("=", 2));
  assert(
    entries.every((row) => row.length === 2) &&
      new Set(entries.map((row) => row[0])).size === entries.length,
    "INVALID_BOOTSTRAP_RUNTIME",
  );
  const env = Object.fromEntries(entries);
  assert(
    CLOSED_FLAGS.every((key) => env[key] === "false") &&
      env.RECAPTCHA_MODE === "off" &&
      env.LEARNER_PROGRESS_ACCESS_MODE === "closed",
    "BOOTSTRAP_ACTIVATION_FORBIDDEN",
  );
  return canonical({
    ...Object.fromEntries(CLOSED_FLAGS.map((key) => [key, env[key]])),
    LEARNER_PROGRESS_ACCESS_MODE: env.LEARNER_PROGRESS_ACCESS_MODE,
  });
}
