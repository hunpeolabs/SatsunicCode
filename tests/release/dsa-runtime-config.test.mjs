import test from "node:test";
import assert from "node:assert/strict";
import { readFile, mkdtemp, cp, writeFile, rm } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  keys,
  digest,
  validateConfig,
  runtimeDotenv,
} from "../../scripts/production-config.mjs";
import { validatePolicy, policyDigest } from "../../scripts/release/policy.mjs";
import { verifyDsaRuntimeImplementation } from "../../scripts/release/package.mjs";
import { canonical, sha256 } from "../../scripts/release/core.mjs";
const require = createRequire(import.meta.url);
const activation = require("../../scripts/release/function-environment.cjs");
const root = path.resolve(import.meta.dirname, "../..");
const shipped = JSON.parse(
  await readFile(path.join(root, "config/release-policy.json"), "utf8"),
);
const pins = Object.fromEntries(
  activation.DSA_RUNTIME_KEYS.map((k, i) => [
    k,
    String.fromCharCode(97 + i).repeat(64),
  ]),
);
function config() {
  return {
    ...Object.fromEntries(keys.map((k) => [k, "disabled"])),
    VITE_FIREBASE_ENV: "production",
    VITE_FIREBASE_API_KEY: "AIza" + "a".repeat(35),
    VITE_FIREBASE_APP_ID: "1:295420145391:web:" + "a".repeat(22),
    VITE_FIREBASE_STORAGE_BUCKET: "satsuniccode.firebasestorage.app",
    VITE_GOOGLE_CLIENT_ID: "295420145391-example.apps.googleusercontent.com",
    VITE_FIREBASE_MEASUREMENT_ID: "G-EXAMPLE",
    VITE_FIREBASE_ANALYTICS_REVIEWED: "true",
    VITE_RECAPTCHA_ENABLED: "false",
    VITE_FEEDCODE_GROWTH_ENABLED: "false",
    VITE_FEEDCODE_ACHIEVEMENTS_ENABLED: "false",
    VITE_FEEDCODE_FEEDBACK_ENABLED: "false",
    STUDIO_ENABLED: "false",
    COMMUNITY_PROGRESS_ENABLED: "false",
    LEARNER_PROGRESS_ENABLED: "false",
    LEARNER_PROGRESS_ACCESS_MODE: "closed",
    RECAPTCHA_MODE: "off",
    RECAPTCHA_LIVE_ENABLED: "false",
    RECAPTCHA_THRESHOLD: "0.3",
    RECAPTCHA_MONTHLY_LIMIT: "1000",
    PRODUCTION_FUNCTIONS_BASELINE: "not-deployed",
  };
}
function policy(values) {
  const p = {
    ...structuredClone(shipped),
    mode: "automatic",
    bootstrap: null,
    baseline: { kind: "github-attestation", artifactName: "known-good" },
    provenance: {
      ...shipped.provenance,
      adapter: "github",
      entitlementVerified: true,
    },
    qualification: { ...shipped.qualification, credentialAccessApproved: true },
    configDigest: digest(values),
    dsaRuntimeRevisions: { ...pins },
  };
  delete p.scopedActivation;
  return p;
}
const parse = (text) =>
  Object.fromEntries(
    text
      .trimEnd()
      .split("\n")
      .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
  );
test("closed absent/empty revisions retain existing config digest and serialize explicit backend closure", () => {
  const baseline = config(),
    env = { ...baseline, PRODUCTION_CONFIG_SHA256: digest(baseline) };
  assert.deepEqual(validateConfig(env), baseline);
  assert.deepEqual(
    validateConfig({
      ...env,
      ...Object.fromEntries(activation.DSA_RUNTIME_KEYS.map((k) => [k, ""])),
    }),
    baseline,
  );
  const runtime = parse(runtimeDotenv(baseline));
  for (const k of activation.DSA_RUNTIME_KEYS) assert.equal(runtime[k], "");
  assert(!Object.keys(runtime).some((k) => k.startsWith("VITE_")));
  assert.deepEqual(verifyDsaRuntimeImplementation("/nonexistent", baseline), {
    state: "CLOSED",
  });
});
test("complete exact policy pins roundtrip through digest/backend.env/function projection", () => {
  const full = { ...config(), ...pins },
    p = policy(full);
  validatePolicy(p);
  const validated = validateConfig(full, { policy: p });
  assert.equal(digest(validated), p.configDigest);
  assert.notEqual(digest(validated), digest(config()));
  const runtime = parse(runtimeDotenv(validated));
  for (const k of activation.DSA_RUNTIME_KEYS)
    assert.equal(runtime[k], pins[k]);
  assert.deepEqual(
    activation.validateDsaRuntimeReadback(
      runtime,
      activation.functionEnvironment("dispatchDsaExecutionV1", runtime),
    ),
    pins,
  );
  assert.notEqual(
    policyDigest(p),
    policyDigest({
      ...p,
      dsaRuntimeRevisions: {
        ...pins,
        DSA_VERCEL_RUNTIME_REVISION: "d".repeat(64),
      },
    }),
  );
});
test("partial, malformed, unknown or unpinned inputs cannot activate even with matching config digest", () => {
  for (const key of activation.DSA_RUNTIME_KEYS) {
    const full = { ...config(), ...pins };
    delete full[key];
    assert.throws(() => validateConfig(full, { policy: policy(full) }));
    for (const value of [
      "",
      null,
      "disabled",
      "A".repeat(64),
      "a".repeat(63),
      " " + "a".repeat(64),
      "a".repeat(64) + "\n",
    ]) {
      const bad = { ...config(), ...pins, [key]: value };
      assert.throws(() => validateConfig(bad, { policy: policy(bad) }));
    }
    const mismatch = { ...config(), ...pins, [key]: "d".repeat(64) };
    assert.throws(
      () => validateConfig(mismatch, { policy: policy(mismatch) }),
      /reviewed release policy/,
    );
  }
  const full = { ...config(), ...pins };
  assert.throws(
    () => validateConfig({ ...full, PRODUCTION_CONFIG_SHA256: digest(full) }),
    /reviewed release policy/,
  );
  const unpinned = policy(full);
  delete unpinned.dsaRuntimeRevisions;
  assert.throws(() => validateConfig(full, { policy: unpinned }));
  assert.throws(
    () =>
      validateConfig({
        ...config(),
        DSA_VERCEL_UNREVIEWED: "anything",
        PRODUCTION_CONFIG_SHA256: digest(config()),
      }),
    /Unexpected DSA/,
  );
  assert.throws(
    () =>
      validateConfig({
        ...config(),
        VITE_DSA_VERCEL_RUNTIME_REVISION: pins.DSA_VERCEL_RUNTIME_REVISION,
        PRODUCTION_CONFIG_SHA256: digest(config()),
      }),
    /Unexpected frontend/,
  );
  assert.throws(
    () => validateConfig(config(), { policy: policy(config()) }),
    /reviewed release policy/,
  );
});
test("policy rejects partial/extra pins and activation in prepare/bootstrap lifecycle", () => {
  const p = policy({ ...config(), ...pins });
  for (const mode of ["prepare", "bootstrap"])
    assert.throws(() => validatePolicy({ ...p, mode }), /UNREVIEWED_DSA/);
  for (const value of [
    {},
    { ...pins, extra: "x" },
    { ...pins, DSA_VERCEL_RUNTIME_REVISION: "bad" },
    [],
    true,
  ])
    assert.throws(
      () => validatePolicy({ ...p, dsaRuntimeRevisions: value }),
      /UNREVIEWED_DSA/,
    );
  const closed = { ...p };
  delete closed.dsaRuntimeRevisions;
  validatePolicy(closed);
});
test("readback rejects partial, missing, mismatched and stale active revisions while accepting closed absence", () => {
  activation.validateDsaRuntimeReadback({}, {});
  activation.validateDsaRuntimeReadback(
    {},
    Object.fromEntries(activation.DSA_RUNTIME_KEYS.map((k) => [k, ""])),
  );
  assert.throws(
    () => activation.validateDsaRuntimeReadback({}, pins),
    /DSA_RUNTIME_PROVIDER_CONFIG_MISMATCH/,
  );
  for (const key of activation.DSA_RUNTIME_KEYS) {
    const missing = { ...pins };
    delete missing[key];
    assert.throws(() => activation.validateDsaRuntimeReadback(pins, missing));
    assert.throws(
      () =>
        activation.validateDsaRuntimeReadback(pins, {
          ...pins,
          [key]: "d".repeat(64),
        }),
      /DSA_RUNTIME_PROVIDER_CONFIG_MISMATCH/,
    );
  }
});
test("active package uses actual existing compiled seal verifier and rejects revision or copied-byte mismatch", async () => {
  const tmp = await mkdtemp(path.join(tmpdir(), "dsa-compiled-config-test-"));
  try {
    await cp(
      path.join(root, "functions/lib"),
      path.join(tmp, "functions/lib"),
      { recursive: true },
    );
    const seal = JSON.parse(
      await readFile(
        path.join(
          tmp,
          "functions/lib/functions/src/dsa-runtime-source-seal.json",
        ),
        "utf8",
      ),
    );
    const revision = sha256(canonical(seal)),
      full = { ...pins, DSA_VERCEL_IMPLEMENTATION_REVISION: revision };
    assert.equal(
      verifyDsaRuntimeImplementation(tmp, full, root).revision,
      revision,
    );
    assert.throws(
      () => verifyDsaRuntimeImplementation(tmp, pins, root),
      /DSA_DEPLOYED_SOURCE_MISMATCH/,
    );
    await writeFile(
      path.join(tmp, "functions/lib/functions/src/index.js"),
      "changed",
    );
    assert.throws(
      () => verifyDsaRuntimeImplementation(tmp, full, root),
      /DSA_DEPLOYED_SOURCE_MISMATCH/,
    );
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }
});
test("named workflow Environment inputs and consumer contract cover exactly existing DSA revision consumers", async () => {
  const workflow = await readFile(
    path.join(root, ".github/workflows/release.yml"),
    "utf8",
  );
  for (const k of activation.DSA_RUNTIME_KEYS)
    assert(workflow.includes(`${k}: \u0024{{ vars.${k} }}`));
  const c = JSON.parse(
    await readFile(
      path.join(root, "config/production-config-contract.json"),
      "utf8",
    ),
  );
  assert.deepEqual(c.consumers["functions/src/dsa-runtime-source.ts"], [
    "DSA_VERCEL_IMPLEMENTATION_REVISION",
  ]);
  assert.deepEqual(c.consumers["functions/src/dsa-runtime-workers.ts"], [
    "DSA_VERCEL_CREDENTIAL_REVISION",
    "DSA_VERCEL_RUNTIME_REVISION",
  ]);
});
