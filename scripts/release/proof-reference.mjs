import { assert } from "./core.mjs";
export function validateProofReference(reference) {
  assert(
    reference?.kind === "github-attestation" &&
      /^[a-z0-9-]{1,80}$/.test(reference.artifactName ?? "") &&
      Number.isSafeInteger(reference.runId) &&
      reference.runId > 0 &&
      Number.isSafeInteger(reference.artifactId) &&
      reference.artifactId > 0 &&
      /^[a-f0-9]{40}$/.test(reference.revision ?? ""),
    "EXACT_PROOF_ARTIFACT_REQUIRED",
  );
  return reference;
}
export function validateProofMetadata(
  reference,
  policy,
  run,
  artifact,
  now = Date.now(),
) {
  validateProofReference(reference);
  assert(
    run.id === reference.runId &&
      run.status === "completed" &&
      run.conclusion === "success" &&
      ["push", "workflow_dispatch"].includes(run.event) &&
      run.head_branch === "main" &&
      run.head_sha === reference.revision &&
      run.head_repository?.full_name === policy.repository &&
      run.path === policy.workflow,
    "UNTRUSTED_PROOF_RUN",
  );
  assert(
    artifact.id === reference.artifactId &&
      artifact.name === reference.artifactName &&
      artifact.expired === false &&
      Date.parse(artifact.expires_at) > now &&
      artifact.workflow_run?.id === reference.runId &&
      artifact.workflow_run.head_sha === reference.revision,
    "PROOF_ARTIFACT_BINDING_MISMATCH",
  );
  return artifact;
}
