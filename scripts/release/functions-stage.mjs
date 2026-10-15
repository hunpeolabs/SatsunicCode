import { requireVerifiedAdmission } from "./admission.mjs";
import { assert, canonical } from "./core.mjs";
import { completeRecoveryInvokers } from "./recovery-invokers.mjs";
export async function deployFunctionsStage(
  admission,
  m,
  workspace,
  ports,
  evidence,
) {
  requireVerifiedAdmission(admission);
  assert(
    canonical(admission.manifest) === canonical(m),
    "FUNCTION_STAGE_MANIFEST_MISMATCH",
  );
  const active = admission.bindings.bootstrapActiveContinuation;
  assert(
    !active || admission.policy.mode === "bootstrap",
    "ACTIVE_BOOTSTRAP_ONLY",
  );
  if (!active) await ports.firebaseDeploy("functions", workspace);
  const verified = await ports.verifyFunctions(m, workspace);
  const invokers = await completeRecoveryInvokers(
    admission,
    m,
    workspace,
    ports,
    evidence,
  );
  return {
    ...verified,
    ...(active
      ? { functionDeploySkipped: true, reason: "ACTIVE_SOURCE_VERIFIED" }
      : {}),
    recoveryInvokers: invokers,
  };
}
