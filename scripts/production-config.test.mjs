import test from "node:test";
import assert from "node:assert/strict";
import {
  mkdtemp,
  mkdir,
  writeFile,
  readFile,
  readdir,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  keys,
  digest,
  validateConfig,
  sourceContract,
  validateSource,
  runtimeDotenv,
  prepare,
} from "./production-config.mjs";

function fixture() {
  const config = Object.fromEntries(keys.map((key) => [key, "disabled"]));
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

    STUDIO_ENABLED: "false",
    COMMUNITY_PROGRESS_ENABLED: "false",
    LEARNER_PROGRESS_ENABLED: "false",
    LEARNER_PROGRESS_ACCESS_MODE: "closed",
    RECAPTCHA_MODE: "off",
    RECAPTCHA_LIVE_ENABLED: "false",
    RECAPTCHA_THRESHOLD: "0.3",
    RECAPTCHA_MONTHLY_LIMIT: "1000",
    PRODUCTION_FUNCTIONS_BASELINE: "not-deployed",
  });
  return { ...config, PRODUCTION_CONFIG_SHA256: digest(config) };
}
test("valid baseline and backend serialization never emit disabled keys or frontend values", () => {
  const config = validateConfig(fixture());
  const text = runtimeDotenv(config);
  assert.match(text, /STUDIO_ENABLED=false/);
  assert.match(text, /RECAPTCHA_SCORE_SITE_KEY=\n/);
  assert.doesNotMatch(text, /VITE_|PRODUCTION_|disabled/);
});
test("every required variable is fail-closed when absent", () => {
  for (const key of [...keys, "PRODUCTION_CONFIG_SHA256"]) {
    const env = fixture();
    delete env[key];
    assert.throws(() => validateConfig(env), undefined, key);
  }
});
test("malformed values, identities and backend activation fail even with matching digest", () => {
  const cases = {
    VITE_FIREBASE_ENV: "emulator",
    VITE_FIREBASE_API_KEY: "bad",
    VITE_FIREBASE_APP_ID: `1:111:web:${"a".repeat(22)}`,
    VITE_FIREBASE_STORAGE_BUCKET: "other.appspot.com",
    VITE_GOOGLE_CLIENT_ID: "other.apps.googleusercontent.com",
    VITE_FIREBASE_MEASUREMENT_ID: "bad",
    VITE_FIREBASE_ANALYTICS_REVIEWED: "TRUE",
    STUDIO_ENABLED: "true",
    COMMUNITY_PROGRESS_ENABLED: "true",
    LEARNER_PROGRESS_ENABLED: "true",
    LEARNER_PROGRESS_ACCESS_MODE: "public",
    VITE_RECAPTCHA_ENABLED: "true",
    RECAPTCHA_MODE: "enforce",
    RECAPTCHA_LIVE_ENABLED: "true",
    VITE_FIREBASE_APPCHECK_SITE_KEY: `6${"x".repeat(25)}`,
    RECAPTCHA_THRESHOLD: "NaN",
    RECAPTCHA_MONTHLY_LIMIT: "1001",
    RECAPTCHA_ALLOWED_HOSTS: "https://example.com",
    PRODUCTION_FUNCTIONS_BASELINE: "verified",
  };
  for (const [key, value] of Object.entries(cases)) {
    const env = fixture();
    env[key] = value;
    env.PRODUCTION_CONFIG_SHA256 = digest(
      Object.fromEntries(keys.map((key) => [key, env[key]])),
    );
    assert.throws(() => validateConfig(env), undefined, key);
  }
});
test("well-shaped but wrong values cannot replace provider baseline", () => {
  for (const [key, value] of [
    ["VITE_FIREBASE_MEASUREMENT_ID", "G-WRONG"],
    ["VITE_FIREBASE_API_KEY", `AIza${"b".repeat(35)}`],
    ["VITE_FIREBASE_ANALYTICS_REVIEWED", "false"],
    ["RECAPTCHA_THRESHOLD", "0.4"],
  ]) {
    const env = fixture();
    env[key] = value;
    assert.throws(() => validateConfig(env), /verified baseline/);
  }
});
test("unknown VITE values and emulator variables are rejected", () => {
  assert.throws(
    () => validateConfig({ ...fixture(), VITE_OVERRIDE: "yes" }),
    /Unexpected/,
  );
  assert.throws(
    () => validateConfig({ ...fixture(), FUNCTIONS_EMULATOR: "true" }),
    /Emulator/,
  );
  assert.throws(
    () =>
      validateConfig({
        ...fixture(),
        FIRESTORE_EMULATOR_HOST: "localhost:8080",
      }),
    /Emulator/,
  );
});
test("consumer edits, additions, removal and missing/malformed source contract block", async () => {
  const root = await mkdtemp(join(tmpdir(), "production-contract-test-"));
  try {
    await mkdir(join(root, "apps/web/src/security"), { recursive: true });
    await mkdir(join(root, "functions/src"), { recursive: true });
    for (const file of ["firebase.ts", "analytics.ts", "security/recaptcha.ts"])
      await writeFile(
        join(root, "apps/web/src", file),
        "export const env = import.meta.env.VITE_FIREBASE_ENV;",
      );
    const env = {
      ...fixture(),
      PRODUCTION_SOURCE_CONTRACT_JSON: JSON.stringify(
        await sourceContract(root),
      ),
    };
    await validateSource(root, env);
    await assert.rejects(
      prepare(root, env, { scope: "functions" }),
      /Functions release BLOCKED/,
    );
    for (const value of ["", "null", "[]", "{}", '{"../escape":"no"}'])
      await assert.rejects(
        validateSource(root, {
          ...env,
          PRODUCTION_SOURCE_CONTRACT_JSON: value,
        }),
      );
    await writeFile(
      join(root, "apps/web/src/firebase.ts"),
      'export const env = "hardcoded";',
    );
    await assert.rejects(validateSource(root, env), /drift/);
    await writeFile(
      join(root, "apps/web/src/firebase.ts"),
      "export const env = import.meta.env.VITE_FIREBASE_ENV;",
    );
    await writeFile(
      join(root, "functions/src/override.ts"),
      'process.env.STUDIO_ENABLED = "true";',
    );
    await assert.rejects(validateSource(root, env), /drift/);
    await rm(join(root, "functions/src/override.ts"));
    await rm(join(root, "apps/web/src/analytics.ts"));
    await assert.rejects(validateSource(root, env), /drift/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
test("no first Functions release or unknown scope can be admitted", async () => {
  await assert.rejects(
    prepare("/unused", fixture(), { scope: "typo" }),
    /Invalid release scope/,
  );
});
test("real Vite build ignores conflicting .env files and restores process env", async () => {
  const root = await mkdtemp(join(tmpdir(), "production-build-test-"));
  const previous = process.env.VITE_UNTRUSTED_LOCAL;
  process.env.VITE_UNTRUSTED_LOCAL = "must-not-leak";
  try {
    const web = join(root, "apps/web");
    await mkdir(join(web, "src/security"), { recursive: true });
    await mkdir(join(root, "functions/src"), { recursive: true });
    await writeFile(
      join(web, "index.html"),
      '<html lang="en"><head><link rel="stylesheet" href="/src/style.css"></head><body><!--discovery-root-start--><div id="root"></div><!--discovery-root-end--><script type="module" src="/src/firebase.ts"></script></body></html>',
    );
    await writeFile(
      join(web, "src/firebase.ts"),
      "document.body.textContent = JSON.stringify({ id: import.meta.env.VITE_FIREBASE_APP_ID, analytics: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID, appCheck: import.meta.env.VITE_FIREBASE_APPCHECK_SITE_KEY, extra: import.meta.env.VITE_UNTRUSTED_LOCAL });",
    );
    await writeFile(join(web, "src/style.css"), "body { color: #111; }");
    for (const file of ["analytics.ts", "security/recaptcha.ts"])
      await writeFile(
        join(web, "src", file),
        "export const env = import.meta.env.VITE_FIREBASE_ENV;",
      );
    for (const file of [
      ".env",
      ".env.local",
      ".env.production",
      ".env.production.local",
    ])
      await writeFile(
        join(web, file),
        "VITE_FIREBASE_MEASUREMENT_ID=G-WRONG\nVITE_UNTRUSTED_LOCAL=must-not-leak",
      );
    await writeFile(
      join(web, "vite.config.ts"),
      'throw Error("Repository config must not run");',
    );
    const env = {
      ...fixture(),
      PRODUCTION_SOURCE_CONTRACT_JSON: JSON.stringify(
        await sourceContract(root),
      ),
    };
    const result = await prepare(root, env, { scope: "hosting" });
    const assets = join(root, "production-candidate/hosting/assets");
    const bundles = (
      await Promise.all(
        (await readdir(assets))
          .filter((name) => name.endsWith(".js"))
          .map((name) => readFile(join(assets, name), "utf8")),
      )
    ).join("");
    assert.match(bundles, /G-EXAMPLE/);
    assert.doesNotMatch(bundles, /G-WRONG|must-not-leak|disabled/);
    assert.equal(result.configSha256, env.PRODUCTION_CONFIG_SHA256);
    assert.equal(result.deployment, "NOT_RUN");
    assert.equal(result.functions, "PREPARED_NOT_DEPLOYED");
    assert.equal(process.env.VITE_UNTRUSTED_LOCAL, "must-not-leak");
    const invalid = { ...env };
    delete invalid.STUDIO_ENABLED;
    await assert.rejects(prepare(root, invalid), /Missing/);
    await assert.rejects(
      readFile(join(root, "production-candidate/manifest.json")),
      /ENOENT/,
    );
    await writeFile(
      join(web, "src/firebase.ts"),
      "import.meta.env.VITE_FIREBASE_ENV; export const broken = ;",
    );
    await assert.rejects(sourceContract(root), /INVALID_ENV_CONSUMER_SOURCE/);
    await assert.rejects(prepare(root, env), /INVALID_ENV_CONSUMER_SOURCE/);
    assert.equal(process.env.VITE_UNTRUSTED_LOCAL, "must-not-leak");
    await assert.rejects(
      readFile(join(root, "production-candidate/manifest.json")),
      /ENOENT/,
    );
  } finally {
    if (previous === undefined) delete process.env.VITE_UNTRUSTED_LOCAL;
    else process.env.VITE_UNTRUSTED_LOCAL = previous;
    await rm(root, { recursive: true, force: true });
  }
});

for (const mode of ["pilot", "PUBLIC", " public", "public ", "unknown", ""])
  test(`closed bootstrap rejects profile-progress mode ${JSON.stringify(mode)}`, () => {
    const env = fixture();
    env.LEARNER_PROGRESS_ACCESS_MODE = mode;
    env.PRODUCTION_CONFIG_SHA256 = digest(
      Object.fromEntries(keys.map((key) => [key, env[key]])),
    );
    assert.throws(() => validateConfig(env));
  });

test("Growth flags fail closed for missing, malformed and unqualified activation", () => {
  for (const key of [
    "VITE_FEEDCODE_GROWTH_ENABLED",
    "VITE_FEEDCODE_ACHIEVEMENTS_ENABLED",
    "VITE_FEEDCODE_FEEDBACK_ENABLED",
  ]) {
    for (const value of [undefined, "", "TRUE", "yes", "true"]) {
      const env = fixture();
      if (value === undefined) delete env[key];
      else env[key] = value;
      env.PRODUCTION_CONFIG_SHA256 = digest(
        Object.fromEntries(keys.map((k) => [k, env[k]])),
      );
      assert.throws(() => validateConfig(env), undefined, `${key}:${value}`);
    }
  }
});
