import activation from "./release/function-environment.cjs";
import { discoveryBuild, verifyDiscoveryArtifact } from "./discovery-build.mjs";
import { createHash } from "node:crypto";
import {
  mkdtemp,
  readFile,
  readdir,
  mkdir,
  writeFile,
  rm,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import { validatePolicy, loadPolicy } from "./release/policy.mjs";
import {
  environmentKeys,
  validateConsumerContract,
} from "./release/source-contract.mjs";

export const keys = [
  "VITE_FIREBASE_ENV",
  "VITE_FIREBASE_API_KEY",
  "VITE_FIREBASE_APP_ID",
  "VITE_FIREBASE_STORAGE_BUCKET",
  "VITE_GOOGLE_CLIENT_ID",
  "VITE_FIREBASE_MEASUREMENT_ID",
  "VITE_FIREBASE_ANALYTICS_REVIEWED",
  "VITE_FIREBASE_APPCHECK_SITE_KEY",
  "VITE_RECAPTCHA_ENABLED",
  "VITE_FEEDCODE_GROWTH_ENABLED",
  "VITE_FEEDCODE_ACHIEVEMENTS_ENABLED",
  "VITE_FEEDCODE_FEEDBACK_ENABLED",

  "VITE_RECAPTCHA_SCORE_SITE_KEY",
  "VITE_RECAPTCHA_CHALLENGE_SITE_KEY",
  "STUDIO_ENABLED",
  "COMMUNITY_PROGRESS_ENABLED",
  "LEARNER_PROGRESS_ENABLED",
  "LEARNER_PROGRESS_ACCESS_MODE",
  "RECAPTCHA_MODE",
  "RECAPTCHA_LIVE_ENABLED",
  "RECAPTCHA_SCORE_SITE_KEY",
  "RECAPTCHA_CHALLENGE_SITE_KEY",
  "RECAPTCHA_ALLOWED_HOSTS",
  "RECAPTCHA_THRESHOLD",
  "RECAPTCHA_MONTHLY_LIMIT",
  "PRODUCTION_FUNCTIONS_BASELINE",
];
const fail = (message) => {
  throw new Error(message);
};
export const digest = (value) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex");
export function validateConfig(env, options = {}) {
  if (options.policy) validatePolicy(options.policy);
  const config = Object.fromEntries(
    keys.map((key) => {
      const value = env[key];
      if (
        typeof value !== "string" ||
        !value ||
        value.trim() !== value ||
        /[\r\n\0]/.test(value)
      )
        fail(`Missing or invalid production variable: ${key}`);
      return [key, value];
    }),
  );
  const dsa = activation.dsaRuntimeEnvironment(env);
  const pins = activation.validateDsaRuntimePolicy(options.policy);
  const active = !!dsa.DSA_VERCEL_RUNTIME_REVISION;
  if (
    (active && !pins) ||
    (pins && activation.DSA_RUNTIME_KEYS.some((key) => dsa[key] !== pins[key]))
  )
    fail("DSA runtime activation differs from reviewed release policy");
  // Keep legacy closed config digests stable; explicit empty revisions serialize below.
  if (active) Object.assign(config, dsa);
  for (const key of Object.keys(env)) {
    if (
      key.startsWith("DSA_VERCEL_") &&
      !activation.DSA_RUNTIME_KEYS.includes(key)
    )
      fail(`Unexpected DSA runtime variable: ${key}`);
    if (key.startsWith("VITE_") && !keys.includes(key))
      fail(`Unexpected frontend variable: ${key}`);
    if (
      /^(FIRESTORE_EMULATOR_HOST|FIREBASE_AUTH_EMULATOR_HOST|FIREBASE_STORAGE_EMULATOR_HOST|FIREBASE_DATABASE_EMULATOR_HOST|FUNCTIONS_EMULATOR)$/.test(
        key,
      ) &&
      env[key]
    )
      fail(`Emulator variable forbidden: ${key}`);
  }
  const check = (key, expression) => {
    if (!expression.test(config[key]))
      fail(`Invalid production variable: ${key}`);
  };
  check("VITE_FIREBASE_ENV", /^production$/);
  check("VITE_FIREBASE_API_KEY", /^AIza[A-Za-z0-9_-]{35}$/);
  check("VITE_FIREBASE_APP_ID", /^1:295420145391:web:[a-f0-9]{22}$/);
  check(
    "VITE_FIREBASE_STORAGE_BUCKET",
    /^satsuniccode\.(firebasestorage\.app|appspot\.com)$/,
  );
  check(
    "VITE_GOOGLE_CLIENT_ID",
    /^295420145391-[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/,
  );
  check("VITE_FIREBASE_MEASUREMENT_ID", /^G-[A-Z0-9]+$/);
  for (const key of [
    "VITE_FIREBASE_ANALYTICS_REVIEWED",
    "VITE_RECAPTCHA_ENABLED",
    "STUDIO_ENABLED",
    "COMMUNITY_PROGRESS_ENABLED",
    "LEARNER_PROGRESS_ENABLED",
    "RECAPTCHA_LIVE_ENABLED",
  ])
    check(key, /^(true|false)$/);
  // Growth stays closed until its secret/runtime/provider contract is qualified.
  // Explicit false values are reviewed baseline inputs, never inferred defaults.
  for (const key of [
    "VITE_FEEDCODE_GROWTH_ENABLED",
    "VITE_FEEDCODE_ACHIEVEMENTS_ENABLED",
    "VITE_FEEDCODE_FEEDBACK_ENABLED",
  ]) {
    check(key, /^(true|false)$/);
    if (config[key] !== "false")
      fail("Growth activation requires a qualified release contract");
  }
  check("LEARNER_PROGRESS_ACCESS_MODE", /^(closed|pilot|public)$/);
  check("RECAPTCHA_MODE", /^(off|observe|enforce)$/);
  check(
    "PRODUCTION_FUNCTIONS_BASELINE",
    options.policy ? /^(not-deployed|managed-by-policy)$/ : /^not-deployed$/,
  );
  check("RECAPTCHA_THRESHOLD", /^(0(?:\.[0-9]+)?|1(?:\.0+)?)$/);
  check("RECAPTCHA_MONTHLY_LIMIT", /^[1-9][0-9]{0,3}$/);
  if (Number(config.RECAPTCHA_MONTHLY_LIMIT) > 1000)
    fail("RECAPTCHA_MONTHLY_LIMIT exceeds supported maximum");
  const siteKeys = [
    "VITE_FIREBASE_APPCHECK_SITE_KEY",
    "VITE_RECAPTCHA_SCORE_SITE_KEY",
    "VITE_RECAPTCHA_CHALLENGE_SITE_KEY",
    "RECAPTCHA_SCORE_SITE_KEY",
    "RECAPTCHA_CHALLENGE_SITE_KEY",
  ];
  for (const key of siteKeys) check(key, /^(disabled|6[A-Za-z0-9_-]{20,100})$/);
  check(
    "RECAPTCHA_ALLOWED_HOSTS",
    /^(disabled|[a-z0-9]+(?:[.-][a-z0-9]+)*(?:,[a-z0-9]+(?:[.-][a-z0-9]+)*)*)$/,
  );
  if (
    (!options.policy || options.policy.mode !== "automatic") &&
    !options.policy?.scopedActivation &&
    config.LEARNER_PROGRESS_ACCESS_MODE !== "closed"
  )
    fail("Profile progress activation requires verified production admission");
  // Bootstrap admission can open only the reviewed per-function scope.
  const scoped = options.policy?.scopedActivation;
  if (scoped) activation.validateScopedActivation(scoped);
  // Automatic admission remains independently verified.
  if (
    (!options.policy || options.policy.mode !== "automatic") &&
    ([
      "STUDIO_ENABLED",
      "COMMUNITY_PROGRESS_ENABLED",
      "LEARNER_PROGRESS_ENABLED",
      "RECAPTCHA_LIVE_ENABLED",
    ].some(
      (key) =>
        config[key] !== "false" &&
        !(
          scoped && ["STUDIO_ENABLED", "LEARNER_PROGRESS_ENABLED"].includes(key)
        ),
    ) ||
      config.RECAPTCHA_MODE !== "off")
  )
    fail("Backend activation has no verified production baseline");
  if (
    (!options.policy || options.policy.mode === "prepare") &&
    (config.VITE_RECAPTCHA_ENABLED !== "false" ||
      siteKeys.some((key) => config[key] !== "disabled") ||
      config.RECAPTCHA_ALLOWED_HOSTS !== "disabled")
  )
    fail(
      "App Check/reCAPTCHA activation differs from verified Hosting baseline",
    );
  if (
    !/^[a-f0-9]{64}$/.test(
      options.policy?.configDigest ?? env.PRODUCTION_CONFIG_SHA256 ?? "",
    ) ||
    digest(config) !==
      (options.policy?.configDigest ?? env.PRODUCTION_CONFIG_SHA256)
  )
    fail(
      "Production configuration differs from independently verified baseline",
    );
  return config;
}

export async function sourceContract(root) {
  const consumers = {};
  async function visit(directory) {
    for (const entry of (
      await readdir(directory, { withFileTypes: true })
    ).sort((a, b) => a.name.localeCompare(b.name))) {
      const path = join(directory, entry.name);
      if (entry.isSymbolicLink())
        fail("Symlinks are forbidden in production source");
      if (entry.isDirectory()) await visit(path);
      else if (/\.[cm]?[jt]sx?$/.test(entry.name)) {
        const text = await readFile(path, "utf8");
        if (environmentKeys(text, path).length)
          consumers[relative(root, path).replaceAll("\\", "/")] = createHash(
            "sha256",
          )
            .update(text)
            .digest("hex");
      }
    }
  }
  await visit(join(root, "apps/web/src"));
  await visit(join(root, "functions/src"));
  return Object.fromEntries(
    Object.entries(consumers).sort(([a], [b]) => a.localeCompare(b)),
  );
}
export async function validateSource(root, env, options = {}) {
  if (options.consumerContract) {
    const actual = await sourceContract(root),
      sources = {};
    for (const file of Object.keys(actual))
      sources[file] = await readFile(join(root, file), "utf8");
    return validateConsumerContract(actual, options.consumerContract, sources);
  }
  let expected;
  try {
    expected = JSON.parse(env.PRODUCTION_SOURCE_CONTRACT_JSON ?? "");
  } catch {
    fail("Missing or invalid production source contract");
  }
  if (
    !expected ||
    Array.isArray(expected) ||
    typeof expected !== "object" ||
    !Object.keys(expected).length ||
    Object.entries(expected).some(
      ([key, value]) =>
        !/^(apps\/web\/src|functions\/src)\/[\w./-]+\.[jt]sx?$/.test(key) ||
        !/^[a-f0-9]{64}$/.test(value),
    )
  )
    fail("Invalid production source contract");
  const actual = await sourceContract(root);
  const sortedExpected = Object.fromEntries(
    Object.entries(expected).sort(([a], [b]) => a.localeCompare(b)),
  );
  if (digest(actual) !== digest(sortedExpected))
    fail(
      "Production env consumer source drift: review required; do not refresh automatically",
    );
  for (const file of [
    "apps/web/src/firebase.ts",
    "apps/web/src/analytics.ts",
    "apps/web/src/security/recaptcha.ts",
  ])
    if (!actual[file]) fail("Required production config consumer missing");
  return actual;
}

export function runtimeDotenv(config) {
  activation.dsaRuntimeEnvironment(config);
  return (
    [...keys, ...activation.DSA_RUNTIME_KEYS]
      .filter(
        (key) => !key.startsWith("VITE_") && !key.startsWith("PRODUCTION_"),
      )
      .map(
        (key) =>
          `${key}=${config[key] === "disabled" ? "" : (config[key] ?? "")}`,
      )
      .join("\n") + "\n"
  );
}

export async function prepare(root, env, options = {}) {
  if (!["hosting", "functions"].includes(options.scope ?? "hosting"))
    fail("Invalid release scope");
  const output = resolve(root, "production-candidate");
  await rm(output, { recursive: true, force: true });
  const config = validateConfig(env, options);
  const source = await validateSource(root, env, options);
  if (options.scope === "functions")
    fail("Functions release BLOCKED: no deployed backend baseline");
  const isolatedEnv = await mkdtemp(join(tmpdir(), "production-vite-env-"));
  const previous = Object.fromEntries(
    [
      ...new Set([
        ...keys.filter((key) => key.startsWith("VITE_")),
        ...Object.keys(process.env).filter((key) => key.startsWith("VITE_")),
        "NODE_ENV",
      ]),
    ].map((key) => [key, process.env[key]]),
  );
  try {
    for (const key of Object.keys(previous))
      if (key.startsWith("VITE_")) delete process.env[key];
    for (const key of keys.filter((key) => key.startsWith("VITE_")))
      process.env[key] = config[key] === "disabled" ? "" : config[key];
    process.env.NODE_ENV = "production";
    const [{ build }, { default: react }] = await Promise.all([
      import("vite"),
      import("@vitejs/plugin-react"),
    ]);
    // Never load repository Vite config, plugins from it, or any .env file. All env consumers are pinned above.
    await build({
      root: join(root, "apps/web"),
      configFile: false,
      envDir: isolatedEnv,
      mode: "production",
      plugins: [react(), discoveryBuild()],
      build: {
        outDir: join(output, "hosting"),
        emptyOutDir: true,
        sourcemap: false,
      },
    });
    await verifyDiscoveryArtifact(join(output, "hosting"));
    const after = await validateSource(root, env, options);
    if (digest(after) !== digest(source))
      fail("Production source changed during the build");
    await mkdir(output, { recursive: true });
    await writeFile(
      join(output, "functions.env.satsuniccode"),
      runtimeDotenv(config),
      { mode: 0o600 },
    );
    const files = {};
    async function hashFiles(dir) {
      for (const entry of await readdir(dir, { withFileTypes: true })) {
        const file = join(dir, entry.name);
        if (entry.isDirectory()) await hashFiles(file);
        else
          files[relative(output, file)] = createHash("sha256")
            .update(await readFile(file))
            .digest("hex");
      }
    }
    await hashFiles(join(output, "hosting"));
    const metadata = {
      schema: 1,
      project: "satsuniccode",
      commit: env.GITHUB_SHA ?? "LOCAL_NOT_RELEASED",
      configSha256: digest(config),
      sourceContractSha256: digest(source),
      files,
      functions: "PREPARED_NOT_DEPLOYED",
      deployment: "NOT_RUN",
      fullProductReadiness: "NOT_READY",
    };
    await writeFile(
      join(output, "manifest.json"),
      JSON.stringify(metadata, null, 2) + "\n",
    );
    return metadata;
  } catch (error) {
    await rm(output, { recursive: true, force: true });
    throw error;
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(isolatedEnv, { recursive: true, force: true });
  }
}

export async function productionOptions(root) {
  try {
    await readFile(join(root, "config/release-policy.json"), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }
  return {
    policy: await loadPolicy(root),
    consumerContract: JSON.parse(
      await readFile(
        join(root, "config/production-config-contract.json"),
        "utf8",
      ),
    ),
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  try {
    const root = resolve(new URL("..", import.meta.url).pathname);
    const options = await productionOptions(root);
    if (process.argv[2] === "check") {
      validateConfig(process.env, options);
      await validateSource(root, process.env, options);
      console.log(
        "PASSED: production variables and source contract; no deployment",
      );
    } else if (process.argv[2] === "prepare") {
      await prepare(root, process.env, {
        ...options,
        scope: process.argv[3] ?? "hosting",
      });
      console.log(
        "PASSED: Hosting candidate prepared; Functions BLOCKED; deployment NOT_RUN",
      );
    } else fail("Use check or prepare [hosting|functions]");
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
