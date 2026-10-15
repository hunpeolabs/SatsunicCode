// Scoped continuation uses update-only existing functions and read-only invoker checks.
const fs = require("node:fs");
const { createHash } = require("node:crypto");
const { assert, canonical, verifyCandidate } = require("./core.mjs");
const { runtimeContractFor } = require("./runtime.mjs");
const { invokerPolicy, policyShape } = require("./invoker-policy.mjs");
function validatePublicPlan(plan, manifest) {
  assert(
    !plan.serviceAccountToDelete &&
      !plan.serviceAccountToCreate &&
      !plan.rolesToRemove?.length &&
      !plan.rolesToAdd?.length &&
      Object.keys(plan.secretAccessPlan ?? {}).length === 0,
    "PUBLIC_APP_DESTRUCTIVE_PLAN_DENIED",
  );
  const updates = [];
  for (const group of Object.values(plan.regionalChangesets ?? {})) {
    assert(
      !group.endpointsToCreate?.length &&
        !group.endpointsToDelete?.length &&
        !group.endpointsToSkip?.length,
      "PUBLIC_APP_UPDATE_ONLY_REQUIRED",
    );
    for (const item of group.endpointsToUpdate ?? []) {
      assert(!item.deleteAndRecreate, "PUBLIC_APP_RECREATE_DENIED");
      updates.push(item.endpoint);
    }
  }
  assert(
    updates.length === 76 &&
      canonical(updates.map((e) => e.id).sort()) ===
        canonical(manifest.functions.map((f) => f.id).sort()),
    "PUBLIC_APP_PLAN_INVENTORY_DRIFT",
  );
  for (const e of updates)
    assert(
      e.project === "satsuniccode" &&
        e.region === "us-central1" &&
        e.serviceAccount === runtimeContractFor(e.id).serviceAccount,
      "PUBLIC_APP_PLAN_IDENTITY_DRIFT",
    );
  return plan;
}
async function verifyExistingInvoker(project, service, invokers, getPolicy) {
  assert(
    project === "satsuniccode" &&
      /^projects\/(satsuniccode|295420145391)\/locations\/us-central1\/services\/[a-z][a-z0-9-]*$/.test(
        service,
      ),
    "PUBLIC_APP_INVOKER_TARGET_DENIED",
  );
  const worker = ["dispatchdsaexecutionv1", "recoverdsaexecutionsv1"].includes(
    service.split("/").at(-1),
  );
  const members = worker
    ? [
        "serviceAccount:release-runner-runtime@satsuniccode.iam.gserviceaccount.com",
      ]
    : ["allUsers"];
  const expected = worker
    ? ["release-runner-runtime@satsuniccode.iam.gserviceaccount.com"]
    : ["public"];
  assert(
    canonical(invokers) === canonical(expected),
    "PUBLIC_APP_INVOKER_DECLARATION_DRIFT",
  );
  const observed = await getPolicy(service);
  const row = {
    kind: worker ? "eventTrigger" : "httpsTrigger",
    principals: members,
  };
  assert(
    policyShape(invokerPolicy(observed, row)) === policyShape(observed),
    "PUBLIC_APP_EXISTING_INVOKER_REQUIRED_NO_WRITE",
  );
  return { readOnly: true };
}
function installPublicAppCliGuard() {
  const file = require.resolve("firebase-tools/lib/gcp/run.js");
  assert(
    createHash("sha256").update(fs.readFileSync(file)).digest("hex") ===
      "3ddc1ae042b6f10a2e03c70415c99b791c74ff8d830ba0f3e43ee721fbaced2d",
    "PUBLIC_APP_RUN_ADAPTER_DRIFT",
  );
  const run = require(file),
    planner = require("firebase-tools/lib/deploy/functions/release/planner.js");
  const original = planner.createDeploymentPlan;
  planner.createDeploymentPlan = async (...args) => {
    const m = await verifyCandidate(
      process.env.RELEASE_DIR,
      process.env.GITHUB_SHA,
    );
    assert(
      m.payloadHash === process.env.APPROVED_APPLICATION_PAYLOAD,
      "PUBLIC_APP_CLI_PAYLOAD_DRIFT",
    );
    return validatePublicPlan(await original(...args), m);
  };
  run.setInvokerCreate = async () => {
    throw Error("PUBLIC_APP_INVOKER_CREATE_DENIED");
  };
  run.setInvokerUpdate = (project, service, invokers) =>
    verifyExistingInvoker(project, service, invokers, run.getIamPolicy);
  run.setIamPolicy = async () => {
    throw Error("PUBLIC_APP_IAM_WRITE_DENIED");
  };
}
module.exports = {
  validatePublicPlan,
  verifyExistingInvoker,
  installPublicAppCliGuard,
};
