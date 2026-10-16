import activation from "./function-environment.cjs";
import { verifyDiscoveryArtifact } from "../discovery-build.mjs";
import { endpointReleaseMetadata } from "./growth-contract.mjs";
import { cp, readFile, mkdir, writeFile } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  validateConfig,
  validateSource,
  digest,
  runtimeDotenv,
  productionOptions,
} from "../production-config.mjs";
import { policyDigest } from "./policy.mjs";
import { validateProfileProgressInventory } from "./profile-progress.mjs";
import { verifyLabArchive } from "./lab-artifact.mjs";
import { validateRuntimeContract, BUILD_SERVICE_ACCOUNT } from "./runtime.mjs";
import {
  PROJECT,
  assert,
  candidateDir,
  canonical,
  inventory,
  saveJson,
  sha256,
  payloadDigest,
  verifyCandidate,
} from "./core.mjs";

// Reuse the existing compiled verifier; never treat an operator source seal as this identity.
export function verifyDsaRuntimeImplementation(
  root,
  config,
  verifierRoot = root,
) {
  const revisions = activation.dsaRuntimeEnvironment(config);
  if (!revisions.DSA_VERCEL_IMPLEMENTATION_REVISION) return { state: "CLOSED" };
  const compiledRoot = path.join(root, "functions/lib");
  const require = createRequire(import.meta.url);
  const { verifyDsaRuntimeSourceFiles } = require(
    path.join(
      verifierRoot,
      "functions/lib/functions/src/dsa-runtime-source.js",
    ),
  );
  return verifyDsaRuntimeSourceFiles(
    compiledRoot,
    revisions.DSA_VERCEL_IMPLEMENTATION_REVISION,
  );
}

// Gen1 Auth endpoint getters need the exact project during local discovery.
// Reject ambient cross-project input and restore it even when module loading fails.
export function compiledFunctionEndpoints(root) {
  for (const key of ["GCLOUD_PROJECT", "GOOGLE_CLOUD_PROJECT"])
    assert(
      !process.env[key] || process.env[key] === PROJECT,
      "FUNCTION_DISCOVERY_PROJECT_MISMATCH",
    );
  const previous = process.env.GCLOUD_PROJECT;
  process.env.GCLOUD_PROJECT = PROJECT;
  try {
    const require = createRequire(path.join(root, "package.json"));
    const values = require(
      path.join(root, "functions/lib/functions/src/index.js"),
    );
    return Object.entries(values).flatMap(([id, value]) => {
      const endpoint = value?.__endpoint;
      return endpoint ? [[id, endpoint]] : [];
    });
  } finally {
    if (previous === undefined) delete process.env.GCLOUD_PROJECT;
    else process.env.GCLOUD_PROJECT = previous;
  }
}

export async function packageCandidate(
  root = process.cwd(),
  output = candidateDir(),
) {
  await mkdir(path.dirname(output), { recursive: true });
  await mkdir(output, { recursive: false }); // Never overwrite an immutable candidate.
  const revision = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  assert(
    !process.env.GITHUB_SHA || revision === process.env.GITHUB_SHA,
    "REVISION_MISMATCH",
  );
  if (process.env.CI)
    assert(
      !execFileSync("git", ["diff", "--name-only", "HEAD"], {
        cwd: root,
        encoding: "utf8",
      }).trim(),
      "DIRTY_CI_CANDIDATE",
    );
  const options = await productionOptions(root);
  const productionConfig = validateConfig(process.env, options);
  const productionSource = await validateSource(root, process.env, options);
  const prepared = JSON.parse(
    await readFile(
      path.join(root, "production-candidate/manifest.json"),
      "utf8",
    ),
  );
  assert(
    prepared.configSha256 === digest(productionConfig) &&
      prepared.sourceContractSha256 === digest(productionSource),
    "PRODUCTION_PREPARATION_DRIFT",
  );
  const preparedFiles = Object.fromEntries(
    (await inventory(path.join(root, "production-candidate/hosting"))).map(
      (row) => [`hosting/${row.path}`, row.sha256],
    ),
  );
  assert(
    canonical(preparedFiles) === canonical(prepared.files),
    "PREPARED_HOSTING_BYTES_CHANGED",
  );
  const original = JSON.parse(
    await readFile(path.join(root, "firebase.json"), "utf8"),
  );
  assert(
    original.functions?.length === 1 &&
      original.functions[0].codebase === "default" &&
      original.functions[0].runtime === "nodejs22",
    "UNREVIEWED_FIREBASE_CONFIG",
  );
  assert(
    original.firestore.rules === "firestore.rules" &&
      original.firestore.indexes === "firestore.indexes.json" &&
      original.database.rules === "database.rules.json" &&
      original.storage.rules === "storage.rules",
    "UNREVIEWED_RESOURCE_CONFIG",
  );
  await cp(
    path.join(root, "production-candidate/hosting"),
    path.join(output, "hosting"),
    {
      recursive: true,
    },
  );
  await mkdir(path.join(output, "runtime"));
  if (options.policy)
    await saveJson(
      path.join(output, "runtime/lab-artifact.json"),
      await verifyLabArchive(root, path.join(output, "hosting")),
    );
  await writeFile(
    path.join(output, "runtime/backend.env"),
    runtimeDotenv(productionConfig),
    { mode: 0o600 },
  );
  await saveJson(path.join(output, "runtime/production-contract.json"), {
    configSha256: prepared.configSha256,
    sourceContractSha256: prepared.sourceContractSha256,
    sourceContract: productionSource,
    backendBaseline: productionConfig.PRODUCTION_FUNCTIONS_BASELINE,
  });
  if (options.policy)
    await saveJson(
      path.join(output, "runtime/release-policy.json"),
      options.policy,
    );
  for (const name of ["package.json", "package-lock.json", "lib"])
    await cp(
      path.join(root, "functions", name),
      path.join(output, "functions", name),
      { recursive: true },
    );
  verifyDsaRuntimeImplementation(output, productionConfig, root);
  await cp(
    path.join(output, "hosting/discovery-shell.json"),
    path.join(output, "functions/discovery-shell.json"),
  );
  await verifyDiscoveryArtifact(
    path.join(output, "hosting"),
    path.join(output, "functions"),
  );
  await cp(path.join(root, "functions/runner"), path.join(output, "runner"), {
    recursive: true,
  });
  for (const name of [
    "firestore.rules",
    "firestore.indexes.json",
    "database.rules.json",
    "storage.rules",
  ])
    await cp(path.join(root, name), path.join(output, name));
  const config = {
    functions: [
      {
        ...original.functions[0],
        source: "functions",
        predeploy: [],
        ignore: ["node_modules", ".git", "**/.*", "**/*.log"],
      },
    ],
    firestore: original.firestore,
    database: original.database,
    storage: original.storage,
    hosting: { ...original.hosting, public: "hosting" },
  };
  assert(
    config.hosting.rewrites?.some(
      (r) =>
        r.source === "**" &&
        r.function?.functionId === "publicDiscovery" &&
        r.function?.region === "us-central1" &&
        !r.function.pinTag,
    ) && config.hosting.ignore?.includes("discovery-shell.json"),
    "DISCOVERY_HOSTING_CONFIG_INVALID",
  );
  await saveJson(path.join(output, "firebase.json"), config);
  const fnPackage = JSON.parse(
    await readFile(path.join(output, "functions/package.json"), "utf8"),
  );
  const fnLock = JSON.parse(
    await readFile(path.join(output, "functions/package-lock.json"), "utf8"),
  );
  assert(
    canonical(fnPackage.dependencies ?? {}) ===
      canonical(fnLock.packages?.[""]?.dependencies ?? {}),
    "FUNCTION_LOCKFILE_MISMATCH",
  );
  assert(
    fnPackage.scripts?.["gcp-build"] === "" &&
      fnPackage.main === "lib/functions/src/index.js",
    "UNREVIEWED_FUNCTION_BUILD",
  );
  const functions = compiledFunctionEndpoints(root)
    .flatMap(([id, endpoint]) => {
      const metadata = endpointReleaseMetadata(id, endpoint);
      const runtime = validateRuntimeContract(
        {
          serviceAccount: endpoint.serviceAccountEmail,
          minInstances: endpoint.minInstances,
          maxInstances: endpoint.maxInstances,
          concurrency: endpoint.platform === "gcfv1" ? 1 : endpoint.concurrency,
        },
        id,
      );
      return (endpoint.region ?? ["us-central1"]).map((region) => ({
        id,
        region,
        ...metadata,
        runtime,
        buildServiceAccount: BUILD_SERVICE_ACCOUNT,
        environmentVariables: activation.functionEnvironment(
          id,
          Object.fromEntries(
            runtimeDotenv(productionConfig)
              .trimEnd()
              .split("\n")
              .map((line) => {
                const i = line.indexOf("=");
                return [line.slice(0, i), line.slice(i + 1)];
              }),
          ),
        ),
      }));
    })
    .sort((a, b) => a.id.localeCompare(b.id));
  if (options.policy)
    validateProfileProgressInventory(functions, productionConfig);
  const files = await inventory(output);
  for (const row of files) {
    assert(
      !/(^|\/)(\.env[^/]*|[^/]*\.pem|[^/]*\.key|[^/]*\.log|node_modules)(\/|$)/i.test(
        row.path,
      ),
      "FORBIDDEN_ARTIFACT_FILE",
    );
    if (row.path.startsWith("hosting/")) {
      assert(
        !/(^|\/)(private|runner|functions|\.[^/]+)(\/|$)|\.map$/i.test(
          row.path,
        ),
        "PRIVATE_PUBLIC_ARTIFACT",
      );
      const content = await readFile(path.join(output, row.path));
      assert(
        !content.includes(Buffer.from("BEGIN PRIVATE KEY")) &&
          !content.includes(Buffer.from("BEGIN RSA PRIVATE KEY")),
        "SECRET_IN_PUBLIC_ARTIFACT",
      );
    }
  }
  const m = {
    schemaVersion: 1,
    functionContractVersion: 1,
    project: PROJECT,
    revision,
    files,
    functions,
    productionConfigHash: prepared.configSha256,
    productionSourceHash: prepared.sourceContractSha256,
    backendBaseline: productionConfig.PRODUCTION_FUNCTIONS_BASELINE,
    releasePolicyHash: options.policy ? policyDigest(options.policy) : null,
    runnerSourceHash: sha256(
      canonical(files.filter((row) => row.path.startsWith("runner/"))),
    ),
  };
  m.payloadHash = payloadDigest(m);
  const finalSource = await validateSource(root, process.env, options);
  assert(
    digest(finalSource) === digest(productionSource),
    "PRODUCTION_SOURCE_CHANGED_DURING_PACKAGE",
  );
  await saveJson(path.join(output, "manifest.json"), m);
  await verifyCandidate(output, revision);
  return m;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const m = await packageCandidate();
    console.log(`CANDIDATE_PACKAGED ${m.revision} ${m.payloadHash}`);
  } catch {
    console.error("CANDIDATE_PACKAGING_FAILED");
    process.exitCode = 1;
  }
}
