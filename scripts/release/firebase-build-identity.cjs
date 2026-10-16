// Source-owned serialization adapter; never modify generated Firebase CLI files.
const fs = require("node:fs");
const { functionEnvironment } = require("./function-environment.cjs");
const { createHash } = require("node:crypto");
const {
  BUILD_SERVICE_ACCOUNT,
  RUNTIME_CONTRACT,
  runtimeContractFor,
} = require("./runtime.mjs");
const {
  GROWTH_AUTH_EVENTS,
  growthAuthRuntime,
  validateSecretReadback,
} = require("./growth-contract.mjs");
const EXPECTED_SHA =
  "c9fd8ed8e6faf0cad70051cdec048a7a222760384a14b45f5f01d38418d22752";
const EXPECTED_V1_SHA =
  "2e5c43e3c9fe455a5cd9e96abe2cc8c31b1a9eff3f5f2692d30e870ab3329967";
function bindBuildIdentity(value) {
  if (
    !/^projects\/satsuniccode\/locations\/us-central1\/functions\/[A-Za-z][A-Za-z0-9_-]{0,62}$/.test(
      value?.name,
    ) ||
    value.buildConfig?.runtime !== "nodejs22"
  )
    throw new Error("UNTRUSTED_FUNCTION_BUILD_TARGET");
  if (
    value.buildConfig.serviceAccount &&
    value.buildConfig.serviceAccount !== BUILD_SERVICE_ACCOUNT
  )
    throw new Error("UNREVIEWED_EXISTING_BUILD_IDENTITY");
  return {
    ...value,
    ...(value.serviceConfig?.environmentVariables
      ? {
          serviceConfig: {
            ...value.serviceConfig,
            environmentVariables: functionEnvironment(
              value.name.split("/").at(-1),
              value.serviceConfig.environmentVariables,
            ),
          },
        }
      : {}),
    buildConfig: {
      ...value.buildConfig,
      serviceAccount: BUILD_SERVICE_ACCOUNT,
    },
  };
}
function bindAuthBuildIdentity(value) {
  const id = value?.name?.split("/").at(-1);
  const runtime = growthAuthRuntime(id);
  if (
    !runtime ||
    value.name !==
      `projects/satsuniccode/locations/us-central1/functions/${id}` ||
    value.runtime !== "nodejs22" ||
    value.entryPoint !== id ||
    value.eventTrigger?.eventType !== GROWTH_AUTH_EVENTS[id] ||
    value.eventTrigger.resource !== "projects/satsuniccode" ||
    JSON.stringify(value.eventTrigger.failurePolicy) !== '{"retry":{}}' ||
    value.httpsTrigger ||
    value.serviceAccountEmail !== runtime.serviceAccount ||
    value.minInstances !== 0 ||
    value.maxInstances !== 2 ||
    value.timeout !== "60s" ||
    (value.secretEnvironmentVariables?.length ?? 0) !== 0
  )
    throw new Error("UNTRUSTED_AUTH_BUILD_TARGET");
  if (
    value.buildServiceAccount &&
    value.buildServiceAccount !== BUILD_SERVICE_ACCOUNT
  )
    throw new Error("UNREVIEWED_EXISTING_BUILD_IDENTITY");
  return { ...value, buildServiceAccount: BUILD_SERVICE_ACCOUNT };
}
function bindSecretVersions(value, versions = {}) {
  const config = value.buildConfig ? value.serviceConfig : value;
  const bindings = config?.secretEnvironmentVariables ?? [];
  validateSecretReadback(
    bindings,
    { secrets: bindings.map((b) => b.key).sort() },
    versions,
  );
  return value;
}
function validateUpstream(platform = "gcfv2") {
  if (require("firebase-tools/package.json").version !== "15.33.0")
    throw new Error("UNREVIEWED_FIREBASE_CLI_VERSION");
  if (!["gcfv1", "gcfv2"].includes(platform))
    throw new Error("UNREVIEWED_FUNCTION_PLATFORM");
  const file = require.resolve(
    platform === "gcfv1"
      ? "firebase-tools/lib/gcp/cloudfunctions.js"
      : "firebase-tools/lib/gcp/cloudfunctionsv2.js",
  );
  if (
    createHash("sha256").update(fs.readFileSync(file)).digest("hex") !==
    (platform === "gcfv1" ? EXPECTED_V1_SHA : EXPECTED_SHA)
  )
    throw new Error("UNREVIEWED_FUNCTION_SERIALIZER_BYTES");
  return file;
}
const DEDICATED_ACCOUNTS = Object.freeze([
  RUNTIME_CONTRACT.serviceAccount,
  runtimeContractFor("dispatchDsaExecutionV1").serviceAccount,
  BUILD_SERVICE_ACCOUNT.split("/").at(-1),
]);
const IAM_UPSTREAM = {
  "deploy/functions/checkIam.js":
    "40f25fcf498ec4f05051e5d753d68dc73f8cd585dd31123bee61d9e422e39690",
  "commands/deploy.js":
    "bd1732d50a7e12b220207655a5f53efb9e93f33a5fac00832811101ae32b49ba",
  "gcp/iam.js":
    "4f4b74d87e47af3c711979074478efb7e4d5bb6a41f29fdf41f35496cc042b29",
};
async function checkDedicatedServiceAccountIam(
  projectId,
  testPort,
  env = process.env,
) {
  if (projectId !== "satsuniccode") throw new Error("UNTRUSTED_IAM_PROJECT");
  if (env.FIREBASE_SKIP_INFORMATIONAL_IAM)
    throw new Error("IAM_CHECK_BYPASS_FORBIDDEN");
  for (const account of DEDICATED_ACCOUNTS) {
    let result;
    try {
      result = await testPort(
        "https://iam.googleapis.com",
        "v1",
        `projects/${projectId}/serviceAccounts/${account}`,
        ["iam.serviceAccounts.actAs"],
        projectId,
      );
    } catch {
      throw new Error("DEDICATED_SERVICE_ACCOUNT_IAM_CHECK_FAILED");
    }
    if (
      result?.passed !== true ||
      !Array.isArray(result.allowed) ||
      result.allowed.length !== 1 ||
      result.allowed[0] !== "iam.serviceAccounts.actAs" ||
      !Array.isArray(result.missing) ||
      result.missing.length !== 0
    )
      throw new Error("DEDICATED_SERVICE_ACCOUNT_ACTAS_REQUIRED");
  }
}
function validateIamUpstream() {
  for (const [name, digest] of Object.entries(IAM_UPSTREAM)) {
    const file = require.resolve(`firebase-tools/lib/${name}`);
    if (
      createHash("sha256").update(fs.readFileSync(file)).digest("hex") !==
      digest
    )
      throw new Error("UNREVIEWED_IAM_PRECHECK_BYTES");
  }
}
const RECOVERY_UPSTREAM = {
  "deploy/functions/backend.js":
    "1ee0f8d1769933e3d638d3beaabe8088df807d4793273fc4305c528284982299",
  "deploy/functions/release/planner.js":
    "7e904bbb5dd062cb43a898967578ce780f200ee3a101fa0a49f4c7d3ad20f0ff",
};
function validateRecoveryUpstream() {
  for (const [name, digest] of Object.entries(RECOVERY_UPSTREAM)) {
    if (
      createHash("sha256")
        .update(fs.readFileSync(require.resolve(`firebase-tools/lib/${name}`)))
        .digest("hex") !== digest
    )
      throw Error("UNREVIEWED_RECOVERY_PLANNER_BYTES");
  }
}
const recoveryInstalled = new WeakSet();
function installRecoveryConverter(
  api,
  loadContext = () =>
    require("./recovery-cli-trigger.cjs").loadRecoveryCliContext(
      require("node:path").resolve(__dirname, "../.."),
    ),
) {
  if (recoveryInstalled.has(api)) throw Error("RECOVERY_CLI_ALREADY_INSTALLED");
  recoveryInstalled.add(api);
  const originalRead = api.endpointFromFunction;
  const recovery = require("./recovery-cli-trigger.cjs");
  let recoveryContext;
  api.endpointFromFunction = (value) => {
    if (
      value.name?.replace(
        /^projects\/295420145391\//,
        "projects/satsuniccode/",
      ) === recovery.TARGET &&
      value.state === "FAILED"
    ) {
      recoveryContext ??= loadContext();
      return originalRead(
        recovery.restoreFailedDispatchIntent(value, recoveryContext),
      );
    }
    return originalRead(value);
  };
  const planner = require("firebase-tools/lib/deploy/functions/release/planner.js");
  const originalPlan = planner.createDeploymentPlan;
  planner.createDeploymentPlan = async (...args) => {
    const plan = await originalPlan(...args);
    return recoveryContext
      ? recovery.validateRecoveryDeploymentPlan(plan, recoveryContext)
      : plan;
  };
}
function install() {
  const versions = JSON.parse(process.env.RELEASE_SECRET_VERSIONS_JSON ?? "{}");
  if (
    !versions ||
    Array.isArray(versions) ||
    typeof versions !== "object" ||
    Object.entries(versions).some(
      ([k, v]) =>
        !/^[A-Z][A-Z0-9_]{0,99}$/.test(k) ||
        typeof v !== "string" ||
        !/^[1-9][0-9]*$/.test(v),
    )
  )
    throw new Error("IMMUTABLE_SECRET_VERSION_REQUIRED");
  validateRecoveryUpstream();
  validateIamUpstream();
  for (const platform of ["gcfv2", "gcfv1"]) {
    const api = require(validateUpstream(platform));
    const original = api.functionFromEndpoint;
    if (typeof original !== "function")
      throw new Error("FUNCTION_SERIALIZER_UNAVAILABLE");
    api.functionFromEndpoint = (...args) =>
      bindSecretVersions(
        platform === "gcfv1"
          ? bindAuthBuildIdentity(original(...args))
          : bindBuildIdentity(original(...args)),
        versions,
      );
    if (platform === "gcfv2") installRecoveryConverter(api);
  }
  if (process.env.RELEASE_STAGE === "release-public-app")
    require("./public-app-cli-guard.cjs").installPublicAppCliGuard();
  const iam = require("firebase-tools/lib/gcp/iam.js");
  const checks = require("firebase-tools/lib/deploy/functions/checkIam.js");
  checks.checkServiceAccountIam = (projectId) =>
    checkDedicatedServiceAccountIam(projectId, iam.testResourceIamPermissions);
}
module.exports = {
  bindBuildIdentity,
  bindAuthBuildIdentity,
  bindSecretVersions,
  validateUpstream,
  validateIamUpstream,
  checkDedicatedServiceAccountIam,
  DEDICATED_ACCOUNTS,
  validateRecoveryUpstream,
  installRecoveryConverter,
  install,
};
if (module.parent?.id === "internal/preload") install();
