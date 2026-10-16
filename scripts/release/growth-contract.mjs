import { isDeepStrictEqual } from "node:util";

export const GROWTH_SECRET = "FEEDCODE_GROWTH_CAPABILITY_KEY";
export const GROWTH_AUTH_EVENTS = Object.freeze({
  observeGrowthRegistration: "providers/firebase.auth/eventTypes/user.create",
  observeGrowthDeletion: "providers/firebase.auth/eventTypes/user.delete",
});
export const GROWTH_FUNCTION_IDS = Object.freeze([
  "issueFeedbackCapability",
  "submitFeedback",
  "getFeedbackReceipt",
  "listFeedback",
  "getFeedback",
  "changeFeedback",
  "listFeedbackAssignees",
  "getFeedbackStats",
  "createGrowthSession",
  "ingestGrowthEvents",
  "linkGrowthAccount",
  "revokeGrowthSession",
  "projectGrowthEvents",
  "reconcileGrowthEvents",
  "getGrowthSnapshot",
  "getGrowthReportStatus",
  "startGrowthReport",
  "continueGrowthReports",
  "listGrowthLearners",
  "getGrowthLearner",
  "getGrowthHealth",
  "observeGrowthRegistration",
  "observeGrowthLearning",
  "observeGrowthDeletion",
  "startGrowthDeletion",
  "maintainGrowthData",
  "observeGrowthRoadmap",
  "observeGrowthProject",
  "observeGrowthExecutionFailure",
  "collectGrowthBaseline",
  "excludeGrowthStaff",
  "awardDsaAchievement",
  "getOwnAchievements",
  "changeAchievementPreferences",
  "refreshAchievementRanking",
  "getLeaderboard",
]);
const project = "satsuniccode";
const projectNumber = "295420145391";
const account = "release-runtime@satsuniccode.iam.gserviceaccount.com";
const known = new Set(GROWTH_FUNCTION_IDS);
const secretName = /^[A-Z][A-Z0-9_]{0,99}$/;
const versionNumber = /^[1-9][0-9]*$/;
const fail = (ok, code) => {
  if (!ok) throw new Error(code);
};
const same = (a, b, code) => fail(isDeepStrictEqual(a, b), code);
const sorted = (values) => [...values].sort();
export function isGrowthFunction(id) {
  return known.has(id);
}
export function growthAuthRuntime(id) {
  return Object.hasOwn(GROWTH_AUTH_EVENTS, id)
    ? {
        serviceAccount: account,
        minInstances: 0,
        maxInstances: 2,
        concurrency: 1,
      }
    : null;
}
function secretNames(values) {
  fail(
    Array.isArray(values) &&
      values.every((s) => typeof s === "string" && secretName.test(s)),
    "INVALID_FUNCTION_SECRET_NAMES",
  );
  fail(new Set(values).size === values.length, "DUPLICATE_FUNCTION_SECRET");
  return sorted(values);
}
export function endpointReleaseMetadata(id, endpoint) {
  fail(
    endpoint && ["gcfv1", "gcfv2"].includes(endpoint.platform),
    "UNREVIEWED_FUNCTION_PLATFORM",
  );
  const auth = growthAuthRuntime(id);
  if (auth) {
    same(endpoint.platform, "gcfv1", "AUTH_GENERATION_DRIFT");
    same(
      endpoint.eventTrigger,
      {
        eventType: GROWTH_AUTH_EVENTS[id],
        eventFilters: { resource: `projects/${project}` },
        retry: true,
      },
      "AUTH_TRIGGER_DRIFT",
    );
    same(endpoint.timeoutSeconds, 60, "AUTH_TIMEOUT_DRIFT");
    fail(
      !endpoint.callableTrigger &&
        !endpoint.httpsTrigger &&
        !endpoint.scheduleTrigger,
      "AUTH_TRIGGER_KIND_DRIFT",
    );
    same(endpoint.concurrency, undefined, "AUTH_CONCURRENCY_DRIFT");
  } else same(endpoint.platform, "gcfv2", "UNREVIEWED_FUNCTION_PLATFORM");
  const bindings = endpoint.secretEnvironmentVariables ?? [];
  fail(Array.isArray(bindings), "INVALID_ENDPOINT_SECRET_BINDINGS");
  const secrets = secretNames(
    bindings.map((b) => {
      fail(
        b &&
          Object.keys(b).every((k) =>
            ["key", "secret", "projectId"].includes(k),
          ),
        "UNREVIEWED_ENDPOINT_SECRET_BINDING",
      );
      fail(
        (b.secret === undefined || b.secret === b.key) &&
          (b.projectId === undefined || b.projectId === project),
        "CROSS_PROJECT_OR_ALIAS_SECRET",
      );
      return b.key;
    }),
  );
  if (known.has(id))
    same(secrets, auth ? [] : [GROWTH_SECRET], "GROWTH_SECRET_BINDING_DRIFT");
  return {
    platform: endpoint.platform,
    secrets,
    ...(auth
      ? {
          authTrigger: {
            eventType: GROWTH_AUTH_EVENTS[id],
            resource: `projects/${project}`,
            retry: true,
            timeoutSeconds: 60,
          },
        }
      : {}),
  };
}
export function validateFunctionMetadata(f) {
  // Legacy manifests without these fields remain readable only outside Growth.
  if (!known.has(f.id) && f.platform === undefined && f.secrets === undefined)
    return;
  const auth = growthAuthRuntime(f.id);
  same(f.platform, auth ? "gcfv1" : "gcfv2", "FUNCTION_GENERATION_DRIFT");
  const secrets = secretNames(f.secrets);
  same(f.secrets, secrets, "NONCANONICAL_FUNCTION_SECRETS");
  if (known.has(f.id))
    same(secrets, auth ? [] : [GROWTH_SECRET], "GROWTH_SECRET_BINDING_DRIFT");
  if (auth) {
    same(f.runtime, auth, "AUTH_RUNTIME_DRIFT");
    same(
      f.authTrigger,
      {
        eventType: GROWTH_AUTH_EVENTS[f.id],
        resource: `projects/${project}`,
        retry: true,
        timeoutSeconds: 60,
      },
      "AUTH_TRIGGER_DRIFT",
    );
  } else fail(f.authTrigger === undefined, "UNREVIEWED_AUTH_TRIGGER");
}
export function validateGrowthInventory(functions) {
  functions.forEach(validateFunctionMetadata);
  if (!functions.some((f) => known.has(f.id))) return;
  same(
    sorted(functions.filter((f) => known.has(f.id)).map((f) => f.id)),
    sorted(GROWTH_FUNCTION_IDS),
    "INCOMPLETE_GROWTH_INVENTORY",
  );
}
export function requiredFunctionSecrets(functions) {
  functions.forEach(validateFunctionMetadata);
  return sorted(new Set(functions.flatMap((f) => f.secrets ?? [])));
}
export function validateSecretReadiness(readiness, functions) {
  const required = requiredFunctionSecrets(functions);
  same(
    readiness.requiredSecrets,
    required,
    "READINESS_SECRET_INVENTORY_MISMATCH",
  );
  const versions = readiness.secretVersions ?? {};
  fail(
    versions && typeof versions === "object" && !Array.isArray(versions),
    "INVALID_PINNED_SECRET_VERSIONS",
  );
  same(
    sorted(Object.keys(versions)),
    required,
    "READINESS_SECRET_VERSION_INVENTORY_MISMATCH",
  );
  fail(
    Object.values(versions).every(
      (v) => typeof v === "string" && versionNumber.test(v),
    ),
    "IMMUTABLE_SECRET_VERSION_REQUIRED",
  );
  return versions;
}
export function validateSecretVersionMetadata(name, version, metadata) {
  fail(
    secretName.test(name) &&
      typeof version === "string" &&
      versionNumber.test(version),
    "IMMUTABLE_SECRET_VERSION_REQUIRED",
  );
  fail(
    [project, projectNumber].some(
      (p) =>
        metadata?.name === `projects/${p}/secrets/${name}/versions/${version}`,
    ) && metadata.state === "ENABLED",
    "RUNTIME_SECRET_VERSION_NOT_ENABLED",
  );
}
export function validateSecretAccessor(policy, serviceAccount) {
  fail(
    policy?.bindings?.some(
      (b) =>
        b.role === "roles/secretmanager.secretAccessor" &&
        !b.condition &&
        b.members?.includes(`serviceAccount:${serviceAccount}`),
    ),
    "RUNTIME_SECRET_ACCESSOR_REQUIRED",
  );
}
export function validateSecretReadback(actual, expected, versions) {
  const names = secretNames(expected.secrets ?? []);
  fail(Array.isArray(actual), "FUNCTION_SECRET_READBACK_REQUIRED");
  const normalized = actual.map((b) => {
    fail(
      b &&
        [project, projectNumber].includes(b.projectId) &&
        b.key === b.secret &&
        names.includes(b.key) &&
        typeof versions[b.key] === "string" &&
        versionNumber.test(versions[b.key]) &&
        b.version === versions[b.key],
      "FUNCTION_SECRET_BINDING_MISMATCH",
    );
    return b.key;
  });
  same(secretNames(normalized), names, "FUNCTION_SECRET_INVENTORY_MISMATCH");
}
export function validateAuthReadback(actual, expected) {
  validateFunctionMetadata(expected);
  fail(growthAuthRuntime(expected.id), "UNREVIEWED_AUTH_FUNCTION");
  fail(
    actual?.name ===
      `projects/${project}/locations/us-central1/functions/${expected.id}` &&
      actual.status === "ACTIVE" &&
      actual.runtime === "nodejs22" &&
      actual.entryPoint === expected.id &&
      /^[1-9][0-9]*$/.test(String(actual.versionId ?? "")),
    "AUTH_FUNCTION_NOT_ACTIVE",
  );
  same(
    {
      serviceAccount: actual.serviceAccountEmail,
      minInstances: actual.minInstances ?? 0,
      maxInstances: actual.maxInstances,
      concurrency: 1,
    },
    expected.runtime,
    "AUTH_RUNTIME_READBACK_MISMATCH",
  );
  fail(
    actual.timeout === "60s" &&
      actual.eventTrigger?.eventType === expected.authTrigger.eventType &&
      actual.eventTrigger.resource === expected.authTrigger.resource &&
      actual.eventTrigger.service === "firebaseauth.googleapis.com" &&
      isDeepStrictEqual(actual.eventTrigger.failurePolicy, { retry: {} }),
    "AUTH_TRIGGER_READBACK_MISMATCH",
  );
  fail(!actual.httpsTrigger, "AUTH_TRIGGER_KIND_DRIFT");
  validateSecretReadback(actual.secretEnvironmentVariables ?? [], expected, {});
}
