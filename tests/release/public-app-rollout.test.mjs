import test from "node:test";
import strict from "node:assert/strict";
import { readFile } from "node:fs/promises";
import {
  validateCandidateDelta,
  validatePublicIntent,
  invariants,
  AUTHORITY,
} from "../../scripts/release/public-app-rollout.mjs";
import activation from "../../scripts/release/function-environment.cjs";
import {
  APP_REVISION,
  PAYLOAD,
} from "../../scripts/release/component-preflight.mjs";
import { policyDigest } from "../../scripts/release/policy.mjs";
import {
  runtimeContractFor,
  BUILD_SERVICE_ACCOUNT,
} from "../../scripts/release/runtime.mjs";
const policy = JSON.parse(
  await readFile(new URL("../../config/release-policy.json", import.meta.url)),
);
const ctx = {
  revision: "a".repeat(40),
  runId: 123,
  runAttempt: 1,
  retention: {
    schemaVersion: 1,
    priorApplicationRevision: APP_REVISION,
    priorPayloadHash: PAYLOAD,
    currentPayloadHash: "1".repeat(64),
    unionSha256: "4".repeat(64),
    retainedSha256: "5".repeat(64),
    applicationAssets: 156,
    retainedAssets: 33,
  },
};
const ids = [
  ...activation.STUDIO_FUNCTIONS,
  ...activation.PROFILE_FUNCTIONS,
  "dispatchDsaExecutionV1",
  "recoverDsaExecutionsV1",
  "publicDiscovery",
  ...Array.from({ length: 65 }, (_, i) => `handler${i}`),
].sort((a, b) => a.localeCompare(b));
const env = {
  STUDIO_ENABLED: "true",
  LEARNER_PROGRESS_ENABLED: "true",
  LEARNER_PROGRESS_ACCESS_MODE: "public",
  COMMUNITY_PROGRESS_ENABLED: "false",
  RECAPTCHA_LIVE_ENABLED: "false",
  RECAPTCHA_MODE: "off",
};
function fixture() {
  const old = {
    revision: APP_REVISION,
    payloadHash: PAYLOAD,
    runnerSourceHash: "b".repeat(64),
    files: [
      { path: "functions/lib/functions/src/index.js", sha256: "c".repeat(64) },
      { path: "functions/discovery-shell.json", sha256: "d".repeat(64) },
      { path: "runner/entry.py", sha256: "e".repeat(64) },
      { path: "firestore.rules", sha256: "f".repeat(64) },
    ],
    functions: ids.map((id) => ({
      id,
      region: "us-central1",
      runtime: runtimeContractFor(id),
      buildServiceAccount: BUILD_SERVICE_ACCOUNT,
    })),
  };
  const m = {
    ...structuredClone(old),
    revision: ctx.revision,
    payloadHash: "1".repeat(64),
    releasePolicyHash: policyDigest(policy),
    productionConfigHash: policy.configDigest,
  };
  m.files.find((f) => f.path === "functions/discovery-shell.json").sha256 =
    "2".repeat(64);
  m.functions = m.functions.map((f) => ({
    ...f,
    environmentVariables: activation.functionEnvironment(f.id, env),
  }));
  return { old, m };
}
function intent(m, now = Date.now()) {
  return {
    schemaVersion: 2,
    kind: "scoped-public-application-intent",
    project: "satsuniccode",
    revision: ctx.revision,
    runId: ctx.runId,
    runAttempt: ctx.runAttempt,
    payloadHash: m.payloadHash,
    policyHash: policyDigest(policy),
    previousHosting: "sites/satsuniccode/versions/0e8c0794535f39b0",
    authority: AUTHORITY,
    components: ["hosting-assets", "functions"],
    hostingRetention: ctx.retention,
    activation: activation.SCOPED_ACTIVATION,
    noIamWrites: true,
    noRulesWrites: true,
    noIndexWrites: true,
    noRunnerCalls: true,
    e2e: "DEFERRED_NOT_PASSED",
    snapshotDigest: "2".repeat(64),
    invariantDigest: "3".repeat(64),
    issuedAt: new Date(now - 1000).toISOString(),
    expiresAt: new Date(now + 7199000).toISOString(),
  };
}
test("single 76-function candidate permits only exact eight effective flags and derived discovery shell", () => {
  const { old, m } = fixture();
  strict.equal(validateCandidateDelta(old, m, policy), true);
});
for (const [name, mutate] of [
  ["backend code", (m) => (m.files[0].sha256 = "4".repeat(64))],
  ["runner", (m) => (m.runnerSourceHash = "5".repeat(64))],
  ["inventory", (m) => m.functions.pop()],
  [
    "runtime identity",
    (m) =>
      (m.functions[0].runtime = {
        ...m.functions[0].runtime,
        serviceAccount: "other",
      }),
  ],
  [
    "nonallowlisted activation",
    (m) =>
      (m.functions.find(
        (f) => f.id === "publicDiscovery",
      ).environmentVariables.STUDIO_ENABLED = "true"),
  ],
  [
    "profile legacy activation",
    (m) =>
      (m.functions.find(
        (f) => f.id === "publicDiscovery",
      ).environmentVariables.LEARNER_PROGRESS_ACCESS_MODE = "public"),
  ],
  [
    "community",
    (m) =>
      (m.functions[0].environmentVariables.COMMUNITY_PROGRESS_ENABLED = "true"),
  ],
  [
    "rules",
    (m) =>
      (m.files.find((f) => f.path === "firestore.rules").sha256 = "9".repeat(
        64,
      )),
  ],
])
  test("candidate rejects " + name, () => {
    const { old, m } = fixture();
    mutate(m);
    strict.throws(() => validateCandidateDelta(old, m, policy));
  });
test("fresh scoped intent binds exact candidate, run, scope, authority and deadline", () => {
  const { m } = fixture(),
    now = Date.now(),
    i = intent(m, now);
  strict.equal(validatePublicIntent(i, ctx, m, policy, now), i);
  for (const delta of [
    { runId: 124 },
    { runAttempt: 2 },
    { revision: "b".repeat(40) },
    { payloadHash: "0".repeat(64) },
    { noIamWrites: false },
    { components: ["functions", "hosting", "database"] },
    { hostingRetention: { ...ctx.retention, retainedAssets: 34 } },
    { activation: { ...activation.SCOPED_ACTIVATION, profileFunctions: [] } },
    { e2e: "PASSED" },
    { expiresAt: new Date(now - 1).toISOString() },
    { expiresAt: new Date(now + 7200001).toISOString() },
  ])
    strict.throws(() =>
      validatePublicIntent({ ...i, ...delta }, ctx, m, policy, now),
    );
});
function snapshot() {
  const base = "projects/satsuniccode/locations/us-central1/functions/",
    trigger =
      "projects/satsuniccode/locations/asia-southeast1/triggers/dispatch-123";
  const functions = ids.map((id) => ({
    name: base + id,
    serviceConfig: {
      service: `projects/satsuniccode/locations/us-central1/services/${id.toLowerCase()}`,
      serviceAccountEmail: runtimeContractFor(id).serviceAccount,
      ingressSettings: "ALLOW_ALL",
      uri: `https://${id.toLowerCase()}.run.app`,
    },
    ...(id === "dispatchDsaExecutionV1"
      ? {
          eventTrigger: {
            trigger,
            serviceAccountEmail: runtimeContractFor(id).serviceAccount,
          },
        }
      : {}),
  }));
  const mapping = ids.map((id) => ({
    id,
    kind:
      id === "dispatchDsaExecutionV1"
        ? "eventTrigger"
        : id === "recoverDsaExecutionsV1"
          ? "scheduleTrigger"
          : "httpsTrigger",
    principals: ["dispatchDsaExecutionV1", "recoverDsaExecutionsV1"].includes(
      id,
    )
      ? ["serviceAccount:" + runtimeContractFor(id).serviceAccount]
      : ["allUsers"],
  }));
  const services = functions.map((f) => ({
    function: f.name,
    service: {
      uid: "uid-" + f.name.split("/").at(-1),
      invokerIamDisabled: false,
    },
    policy: {
      etag: "e",
      version: 3,
      bindings: [
        {
          role: "roles/run.invoker",
          members: mapping.find((m) => f.name.endsWith("/" + m.id)).principals,
        },
      ],
    },
  }));
  const recover = functions.find((f) =>
    f.name.endsWith("/recoverDsaExecutionsV1"),
  );
  return {
    mapping,
    s: {
      functions,
      services,
      triggers: [
        {
          name: trigger,
          serviceAccount: runtimeContractFor("dispatchDsaExecutionV1")
            .serviceAccount,
          destination: { cloudFunction: base + "dispatchDsaExecutionV1" },
        },
      ],
      schedules: [
        {
          name: "job",
          schedule: "every 5 minutes",
          state: "ENABLED",
          httpTarget: {
            uri: recover.serviceConfig.uri,
            oidcToken: {
              serviceAccountEmail: recover.serviceConfig.serviceAccountEmail,
              audience: recover.serviceConfig.uri,
            },
          },
        },
      ],
    },
  };
}
test("security projection preserves 76 IAM policies, worker routing and scheduler identity", () => {
  const { s, mapping } = snapshot();
  strict.equal(invariants(s, mapping).rows.length, 76);
  for (const mutate of [
    (s) => (s.services[0].service.invokerIamDisabled = true),
    (s) => (s.triggers[0].destination = { cloudFunction: "other" }),
    (s) => (s.schedules[0].httpTarget.oidcToken.serviceAccountEmail = "other"),
    (s) =>
      s.services
        .find((x) => x.function.endsWith("/dispatchDsaExecutionV1"))
        .policy.bindings[0].members.push("allUsers"),
  ]) {
    const value = structuredClone(s);
    mutate(value);
    strict.throws(() => invariants(value, mapping));
  }
});
