import path from "node:path";
import { readFile } from "node:fs/promises";
import { loadPolicy, policyDigest, authorizePolicy } from "./policy.mjs";
import {
  checkAssessment,
  verifySignedRecord,
  admissionFromHandle,
} from "./evidence.mjs";
import { assert, canonical, sha256, validateReadiness } from "./core.mjs";

import {
  validateBootstrapBindings,
  verifyClosedBootstrapRuntime,
} from "./bootstrap.mjs";

const admitted = new WeakSet();
function freeze(value) {
  if (value && typeof value === "object") {
    for (const nested of Object.values(value)) freeze(nested);
    Object.freeze(value);
  }
  return value;
}
export function requireVerifiedAdmission(value) {
  assert(admitted.has(value), "CRYPTOGRAPHIC_ADMISSION_REQUIRED");
  return value;
}

export async function admitCandidate(
  manifest,
  root = process.cwd(),
  env = process.env,
) {
  const policy = await loadPolicy(root);
  assert(
    manifest.releasePolicyHash === policyDigest(policy),
    "RELEASE_POLICY_MISMATCH",
  );
  if (policy.mode === "prepare")
    return { ...authorizePolicy(policy, manifest), policy, bindings: null };
  assert(
    env.RELEASE_ADMISSION_FILE &&
      env.RELEASE_ASSESSMENT_FILE &&
      env.RELEASE_ADMISSION_REVISION &&
      env.RELEASE_RUNTIME_BINDINGS_FILE,
    "SIGNED_EVIDENCE_FILES_REQUIRED",
  );
  const admission = await verifySignedRecord(
    env.RELEASE_ADMISSION_FILE,
    policy,
    env.RELEASE_ADMISSION_REVISION,
  );
  authorizePolicy(policy, manifest, admission);
  const assessmentHandle = await verifySignedRecord(
    env.RELEASE_ASSESSMENT_FILE,
    policy,
    manifest.revision,
  );
  const assessment = checkAssessment(
    admissionFromHandle(assessmentHandle),
    manifest,
    policyDigest(policy),
  );
  const bindings = JSON.parse(
    await readFile(env.RELEASE_RUNTIME_BINDINGS_FILE, "utf8"),
  );
  assert(
    admissionFromHandle(admission).scope.runtimeBindingsDigest ===
      sha256(canonical(bindings)) &&
      assessment.runtimeBindingsDigest === sha256(canonical(bindings)),
    "RUNTIME_BINDINGS_NOT_SIGNED",
  );
  assert(
    assessment.phase ===
      (policy.mode === "bootstrap"
        ? "bootstrap-predeploy"
        : "production-acceptance"),
    "ASSESSMENT_MODE_MISMATCH",
  );
  if (policy.mode === "bootstrap") {
    validateBootstrapBindings(bindings, manifest);
    await verifyClosedBootstrapRuntime(
      env.RELEASE_DIR ??
        path.join(root, ".ai-agent-kit/runtime/cicd-full-release-v1/candidate"),
    );
  } else validateReadiness(bindings, manifest);
  const result = freeze({
    allowed: true,
    mode: policy.mode,
    policy,
    bindings,
    manifest: structuredClone(manifest),
  });
  admitted.add(result);
  return result;
}
