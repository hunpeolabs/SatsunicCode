import test from "node:test";
import strict from "node:assert/strict";
import activation from "../../scripts/release/function-environment.cjs";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const {
  bindBuildIdentity,
} = require("../../scripts/release/firebase-build-identity.cjs");
const open = {
  STUDIO_ENABLED: "true",
  LEARNER_PROGRESS_ENABLED: "true",
  LEARNER_PROGRESS_ACCESS_MODE: "public",
  COMMUNITY_PROGRESS_ENABLED: "false",
  RECAPTCHA_LIVE_ENABLED: "false",
  RECAPTCHA_MODE: "off",
  other: "preserved",
};
test("only three Studio and five Profile handlers activate; legacy and runner stay closed", () => {
  for (const id of [
    ...activation.STUDIO_FUNCTIONS,
    ...activation.PROFILE_FUNCTIONS,
    "getLearnerEnrollment",
    "getNextActions",
    "dispatchDsaExecutionV1",
    "recoverDsaExecutionV1",
    "changeStudioRole",
    "publicDiscovery",
  ]) {
    const desired = activation.functionEnvironment(id, open);
    strict.equal(
      desired.STUDIO_ENABLED,
      activation.STUDIO_FUNCTIONS.includes(id) ? "true" : "false",
    );
    strict.equal(
      desired.LEARNER_PROGRESS_ENABLED,
      activation.PROFILE_FUNCTIONS.includes(id) ? "true" : "false",
    );
    strict.equal(
      desired.LEARNER_PROGRESS_ACCESS_MODE,
      activation.PROFILE_FUNCTIONS.includes(id) ? "public" : "closed",
    );
    strict.equal(desired.other, "preserved");
    strict.equal(desired.COMMUNITY_PROGRESS_ENABLED, "false");
  }
  strict.equal(open.STUDIO_ENABLED, "true");
});
test("closed rollback closes all eight, without affecting independent settings", () => {
  const closed = {
    ...open,
    STUDIO_ENABLED: "false",
    LEARNER_PROGRESS_ENABLED: "false",
    LEARNER_PROGRESS_ACCESS_MODE: "closed",
  };
  for (const id of [
    ...activation.STUDIO_FUNCTIONS,
    ...activation.PROFILE_FUNCTIONS,
  ])
    strict.deepEqual(activation.functionEnvironment(id, closed), closed);
});
test("reviewed scope rejects additional functions, reordered/missing pins and metadata", () => {
  strict.equal(
    activation.validateScopedActivation(activation.SCOPED_ACTIVATION),
    activation.SCOPED_ACTIVATION,
  );
  for (const delta of [
    { studioFunctions: [...activation.STUDIO_FUNCTIONS, "changeStudioRole"] },
    { profileFunctions: [] },
    { editorialPreflightSha256: "a".repeat(64) },
    { extra: true },
  ])
    strict.throws(
      () =>
        activation.validateScopedActivation({
          ...activation.SCOPED_ACTIVATION,
          ...delta,
        }),
      /UNREVIEWED/,
    );
});
test("actual CLI serializer projection preserves identities, unrelated environment and input bytes", () => {
  for (const id of [
    ...activation.STUDIO_FUNCTIONS,
    ...activation.PROFILE_FUNCTIONS,
    "dispatchDsaExecutionV1",
    "publicDiscovery",
  ]) {
    const value = {
      name: `projects/satsuniccode/locations/us-central1/functions/${id}`,
      buildConfig: { runtime: "nodejs22" },
      serviceConfig: {
        serviceAccountEmail: "preserve",
        environmentVariables: { ...open },
      },
    };
    const before = JSON.stringify(value),
      bound = bindBuildIdentity(value);
    strict.deepEqual(
      bound.serviceConfig.environmentVariables,
      activation.functionEnvironment(id, open),
    );
    strict.equal(bound.serviceConfig.serviceAccountEmail, "preserve");
    strict.equal(JSON.stringify(value), before);
  }
});
import {
  keys,
  digest,
  validateConfig,
} from "../../scripts/production-config.mjs";
import { readFile } from "node:fs/promises";
test("bootstrap scoped admission permits only reviewed public flags and denies unrelated activation", async () => {
  const config = Object.fromEntries(keys.map((k) => [k, "disabled"]));
  Object.assign(config, {
    VITE_FIREBASE_ENV: "production",
    VITE_FIREBASE_API_KEY: `AIza${"a".repeat(35)}`,
    VITE_FIREBASE_APP_ID: `1:295420145391:web:${"a".repeat(22)}`,
    VITE_FIREBASE_STORAGE_BUCKET: "satsuniccode.firebasestorage.app",
    VITE_GOOGLE_CLIENT_ID: "295420145391-example.apps.googleusercontent.com",
    VITE_FIREBASE_MEASUREMENT_ID: "G-EXAMPLE",
    VITE_FIREBASE_ANALYTICS_REVIEWED: "true",
    VITE_RECAPTCHA_ENABLED: "false",
    VITE_FEEDCODE_GROWTH_ENABLED: "false",
    VITE_FEEDCODE_ACHIEVEMENTS_ENABLED: "false",
    VITE_FEEDCODE_FEEDBACK_ENABLED: "false",
    STUDIO_ENABLED: "true",
    COMMUNITY_PROGRESS_ENABLED: "false",
    LEARNER_PROGRESS_ENABLED: "true",
    LEARNER_PROGRESS_ACCESS_MODE: "public",
    RECAPTCHA_MODE: "off",
    RECAPTCHA_LIVE_ENABLED: "false",
    RECAPTCHA_THRESHOLD: "0.3",
    RECAPTCHA_MONTHLY_LIMIT: "1000",
    PRODUCTION_FUNCTIONS_BASELINE: "not-deployed",
  });
  const base = JSON.parse(
    await readFile(
      new URL("../../config/release-policy.json", import.meta.url),
      "utf8",
    ),
  );
  const policy = {
    ...base,
    configDigest: digest(config),
    scopedActivation: activation.SCOPED_ACTIVATION,
  };
  strict.deepEqual(validateConfig(config, { policy }), config);
  strict.throws(
    () =>
      validateConfig(config, {
        policy: { ...policy, scopedActivation: undefined },
      }),
    /activation/,
  );
  for (const [key, value] of [
    ["COMMUNITY_PROGRESS_ENABLED", "true"],
    ["RECAPTCHA_LIVE_ENABLED", "true"],
    ["RECAPTCHA_MODE", "enforce"],
  ]) {
    const bad = { ...config, [key]: value };
    strict.throws(
      () =>
        validateConfig(bad, {
          policy: { ...policy, configDigest: digest(bad) },
        }),
      /activation/,
    );
  }
  strict.throws(
    () =>
      validateConfig(config, {
        policy: {
          ...policy,
          scopedActivation: {
            ...activation.SCOPED_ACTIVATION,
            studioFunctions: ["changeStudioRole"],
          },
        },
      }),
    /UNREVIEWED/,
  );
});
