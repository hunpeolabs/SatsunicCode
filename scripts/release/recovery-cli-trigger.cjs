// Only the reviewed failed-create shell may regain its original event intent.
const fs = require("node:fs");
const path = require("node:path");
const { assert, canonical, sha256, payloadDigest } = require("./core.mjs");
const {
  RECOVERY_RECORD_SHA256,
  validateRecoveryRecord,
  normalizeResource,
} = require("./bootstrap-recovery.mjs");
const { validateBootstrapBindings } = require("./bootstrap.mjs");
const { verifyKmsEnvelope } = require("./kms.mjs");
const { BUILD_SERVICE_ACCOUNT, runtimeContractFor } = require("./runtime.mjs");
const contexts = new WeakSet();
const TARGET =
  "projects/satsuniccode/locations/us-central1/functions/dispatchDsaExecutionV1";
function verifyCliCandidate(directory) {
  assert(
    path.isAbsolute(directory),
    "RECOVERY_CLI_ABSOLUTE_CANDIDATE_REQUIRED",
  );
  const root = fs.realpathSync(directory);
  const m = JSON.parse(fs.readFileSync(path.join(root, "manifest.json")));
  assert(
    m.files?.length > 0 &&
      m.files.length <= 1000 &&
      m.payloadHash === payloadDigest(m),
    "RECOVERY_CLI_MANIFEST_INVALID",
  );
  const seen = new Set();
  for (const f of m.files) {
    assert(
      typeof f.path === "string" &&
        !f.path.split("/").some((x) => !x || x === "." || x === "..") &&
        !/[\\\r\n\0]/.test(f.path) &&
        !path.isAbsolute(f.path) &&
        !seen.has(f.path),
      "RECOVERY_CLI_FILE_INVALID",
    );
    seen.add(f.path);
    const file = path.join(root, f.path);
    assert(
      fs.realpathSync(file).startsWith(root + path.sep) &&
        fs.lstatSync(file).isFile() &&
        !fs.lstatSync(file).isSymbolicLink(),
      "RECOVERY_CLI_FILE_INVALID",
    );
    assert(
      fs.statSync(file).size <= 32 * 1024 * 1024 &&
        sha256(fs.readFileSync(file)) === f.sha256,
      "RECOVERY_CLI_FILE_DRIFT",
    );
  }
  return m;
}
function loadRecoveryCliContext(
  root,
  env = process.env,
  verifyCandidate = verifyCliCandidate,
) {
  assert(
    path.isAbsolute(root) &&
      path.isAbsolute(env.RELEASE_DIR ?? "") &&
      path.isAbsolute(env.RELEASE_RUNTIME_BINDINGS_FILE ?? ""),
    "RECOVERY_CLI_ABSOLUTE_PATHS_REQUIRED",
  );
  const recordBytes = fs.readFileSync(
    path.join(root, "config/bootstrap-recovery.json"),
  );
  assert(
    sha256(recordBytes) === RECOVERY_RECORD_SHA256,
    "RECOVERY_RECORD_HASH_MISMATCH",
  );
  const record = JSON.parse(recordBytes);
  const policy = JSON.parse(
    fs.readFileSync(path.join(root, "config/release-policy.json")),
  );
  const manifest = verifyCandidate(env.RELEASE_DIR);
  assert(
    manifest.revision === env.GITHUB_SHA &&
      /^[a-f0-9]{40}$/.test(env.GITHUB_SHA),
    "RECOVERY_CLI_REVISION_MISMATCH",
  );
  const bytes = fs.readFileSync(env.RELEASE_RUNTIME_BINDINGS_FILE);
  const envelope = JSON.parse(
    fs.readFileSync(env.RELEASE_RUNTIME_BINDINGS_FILE + ".signature.json"),
  );
  const message = verifyKmsEnvelope(bytes, envelope, policy, env.GITHUB_SHA);
  assert(
    message.subjectName === "runtime-bindings.json",
    "RECOVERY_CLI_SUBJECT_INVALID",
  );
  const binding = JSON.parse(bytes);
  validateBootstrapBindings(binding, manifest);
  validateRecoveryRecord(record, manifest);
  assert(
    binding.bootstrapContinuation?.recordHash === RECOVERY_RECORD_SHA256,
    "RECOVERY_CLI_SIGNED_CONTINUATION_REQUIRED",
  );
  const freeze = (value) => {
    if (value && typeof value === "object") {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  };
  const context = freeze({ record, manifest, binding });
  contexts.add(context);
  return context;
}
function restoreFailedDispatchIntent(f, context) {
  assert(contexts.has(context), "RECOVERY_CLI_VERIFIED_CONTEXT_REQUIRED");
  const r = context.record;
  validateRecoveryRecord(r, context.manifest);
  validateBootstrapBindings(context.binding, context.manifest);
  assert(
    normalizeResource(f.name) === TARGET &&
      f.state === "FAILED" &&
      f.environment === "GEN_2" &&
      !f.eventTrigger &&
      Object.keys(f.serviceConfig ?? {}).length === 0,
    "RECOVERY_CLI_FAILED_DISPATCH_REQUIRED",
  );
  const pin = r.resources.find((x) => x.name === TARGET);
  assert(
    pin &&
      normalizeResource(f.buildConfig?.build) === pin.build &&
      f.buildConfig.runtime === "nodejs22" &&
      f.buildConfig.entryPoint === "dispatchDsaExecutionV1" &&
      normalizeResource(f.buildConfig.serviceAccount) === BUILD_SERVICE_ACCOUNT,
    "RECOVERY_CLI_BUILD_DRIFT",
  );
  assert(
    canonical(f.buildConfig.source?.storageSource) === canonical(pin.source) &&
      canonical(f.buildConfig.sourceProvenance?.resolvedStorageSource) ===
        canonical(pin.source),
    "RECOVERY_CLI_SOURCE_DRIFT",
  );
  const decl = r.declarations.dispatchDsaExecutionV1;
  assert(
    decl?.eventTrigger &&
      decl.serviceAccountEmail ===
        runtimeContractFor("dispatchDsaExecutionV1").serviceAccount,
    "RECOVERY_CLI_EVENT_DECLARATION_INVALID",
  );
  const event = decl.eventTrigger;
  const eventFilters = [
    ...Object.entries(event.eventFilters ?? {}).map(([attribute, value]) => ({
      attribute,
      value,
    })),
    ...Object.entries(event.eventFilterPathPatterns ?? {}).map(
      ([attribute, value]) => ({
        attribute,
        value,
        operator: "match-path-pattern",
      }),
    ),
  ];
  return {
    ...f,
    eventTrigger: {
      eventType: event.eventType,
      eventFilters,
      triggerRegion: r.eventRegion,
      serviceAccountEmail: decl.serviceAccountEmail,
      retryPolicy: event.retry
        ? "RETRY_POLICY_RETRY"
        : "RETRY_POLICY_DO_NOT_RETRY",
    },
  };
}
function validateRecoveryDeploymentPlan(plan, context) {
  assert(contexts.has(context), "RECOVERY_CLI_VERIFIED_CONTEXT_REQUIRED");
  const groups = Object.values(plan.regionalChangesets ?? {});
  assert(
    groups.length > 0 &&
      !plan.serviceAccountToDelete &&
      !plan.rolesToRemove?.length,
    "RECOVERY_CLI_DESTRUCTIVE_PLAN_FORBIDDEN",
  );
  const updates = [];
  for (const group of groups) {
    assert(
      !group.endpointsToCreate?.length &&
        !group.endpointsToDelete?.length &&
        !group.endpointsToSkip?.length,
      "RECOVERY_CLI_NON_UPDATE_PLAN_FORBIDDEN",
    );
    for (const update of group.endpointsToUpdate ?? []) {
      assert(
        !update.deleteAndRecreate,
        "RECOVERY_CLI_DELETE_RECREATE_FORBIDDEN",
      );
      updates.push(update.endpoint);
    }
  }
  assert(
    canonical(updates.map((e) => e.id).sort()) ===
      canonical(context.manifest.functions.map((f) => f.id).sort()),
    "RECOVERY_CLI_PLAN_INVENTORY_MISMATCH",
  );
  const dispatch = updates.find((e) => e.id === "dispatchDsaExecutionV1");
  assert(
    dispatch?.eventTrigger?.region === context.record.eventRegion &&
      dispatch.eventTrigger.eventType ===
        context.record.declarations.dispatchDsaExecutionV1.eventTrigger
          .eventType,
    "RECOVERY_CLI_PLAN_EVENT_DRIFT",
  );
  return plan;
}
module.exports = {
  TARGET,
  verifyCliCandidate,
  loadRecoveryCliContext,
  restoreFailedDispatchIntent,
  validateRecoveryDeploymentPlan,
};
