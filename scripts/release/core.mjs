import { createHash } from "node:crypto";
import { readdir, readFile, lstat, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { validateRuntimeContract, validateBuildIdentity } from "./runtime.mjs";
import {
  isGrowthFunction,
  validateGrowthInventory,
  validateSecretReadiness,
} from "./growth-contract.mjs";

export const PROJECT = "satsuniccode";
export const REQUIRED_CHECKS = [
  "acceptance",
  "privacy",
  "authentication",
  "appCheck",
  "collaboration",
  "runnerIsolation",
  "content",
  "restoreDrill",
  "rollbackDrill",
  "observability",
  "backwardCompatibility",
];
export const sha256 = (bytes) =>
  createHash("sha256").update(bytes).digest("hex");
export const payloadDigest = (m) =>
  sha256(
    canonical({
      files: m.files,
      functions: m.functions,
      productionConfigHash: m.productionConfigHash,
      productionSourceHash: m.productionSourceHash,
      backendBaseline: m.backendBaseline,
      releasePolicyHash: m.releasePolicyHash,
      functionContractVersion: m.functionContractVersion,
    }),
  );
export const canonical = (value) =>
  JSON.stringify(value, (_, item) =>
    item && typeof item === "object" && !Array.isArray(item)
      ? Object.fromEntries(
          Object.keys(item)
            .sort()
            .map((key) => [key, item[key]]),
        )
      : item,
  );
export function assert(condition, code) {
  if (!condition) throw new Error(code);
}
export const candidateDir = () =>
  path.resolve(
    process.env.RELEASE_DIR ??
      ".ai-agent-kit/runtime/cicd-full-release-v1/candidate",
  );
export const evidenceDir = () =>
  path.resolve(
    process.env.RELEASE_EVIDENCE_DIR ??
      ".ai-agent-kit/runtime/cicd-full-release-v1/evidence",
  );
export async function saveJson(file, value) {
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
}
export async function inventory(root, prefix = "") {
  const rows = [];
  for (const name of (await readdir(path.join(root, prefix))).sort()) {
    const relative = path.posix.join(prefix, name);
    assert(!/[\r\n\\]/.test(relative), "UNSAFE_ARTIFACT_PATH");
    const stat = await lstat(path.join(root, relative));
    assert(!stat.isSymbolicLink(), "ARTIFACT_SYMLINK");
    if (stat.isDirectory()) rows.push(...(await inventory(root, relative)));
    else {
      assert(stat.isFile(), "UNSUPPORTED_ARTIFACT_ENTRY");
      rows.push({
        path: relative,
        sha256: sha256(await readFile(path.join(root, relative))),
      });
    }
  }
  return rows;
}
export function validateManifest(m) {
  assert(
    m?.schemaVersion === 1 && m.project === PROJECT,
    "WRONG_RELEASE_TARGET",
  );
  assert(/^[a-f0-9]{40}$/.test(m.revision), "INVALID_REVISION");
  assert(Array.isArray(m.files) && m.files.length > 0, "EMPTY_ARTIFACT");
  const paths = new Set();
  for (const row of m.files) {
    assert(
      (typeof row.path === "string" &&
        /^(hosting|functions|runner|runtime)\//.test(row.path)) ||
        [
          "firebase.json",
          "firestore.rules",
          "firestore.indexes.json",
          "database.rules.json",
          "storage.rules",
        ].includes(row.path),
      "UNEXPECTED_ARTIFACT_PATH",
    );
    assert(
      !row.path
        .split("/")
        .some((part) => !part || part === ".." || part === ".") &&
        !/[\\\r\n]/.test(row.path),
      "UNSAFE_ARTIFACT_PATH",
    );
    assert(
      !paths.has(row.path) && /^[a-f0-9]{64}$/.test(row.sha256),
      "INVALID_ARTIFACT_HASH",
    );
    paths.add(row.path);
  }
  for (const file of [
    "firebase.json",
    "firestore.rules",
    "firestore.indexes.json",
    "database.rules.json",
    "storage.rules",
    "functions/package.json",
    "functions/package-lock.json",
    "functions/lib/functions/src/index.js",
  ])
    assert(paths.has(file), "INCOMPLETE_RELEASE_PAYLOAD");
  // Legacy payloads remain verifiable for rollback. Renderer payloads require both bound shells.
  assert(
    paths.has("hosting/index.html") ||
      (paths.has("hosting/discovery-shell.json") &&
        paths.has("functions/discovery-shell.json") &&
        m.functions?.some((f) => f.id === "publicDiscovery")),
    "INCOMPLETE_RELEASE_PAYLOAD",
  );
  assert(
    m.files.some((row) => row.path.startsWith("runner/")),
    "INCOMPLETE_RUNNER_PAYLOAD",
  );
  assert(
    m.runnerSourceHash ===
      sha256(
        canonical(m.files.filter((row) => row.path.startsWith("runner/"))),
      ),
    "INVALID_RUNNER_HASH",
  );
  assert(
    Array.isArray(m.functions) && m.functions.length > 0,
    "MISSING_FUNCTION_INVENTORY",
  );
  const names = new Set();
  assert(
    m.functionContractVersion === undefined || m.functionContractVersion === 1,
    "UNREVIEWED_FUNCTION_CONTRACT_VERSION",
  );
  if (m.functions.some((f) => isGrowthFunction(f.id)))
    assert(
      m.functionContractVersion === 1,
      "GROWTH_FUNCTION_CONTRACT_REQUIRED",
    );
  validateGrowthInventory(m.functions);
  for (const f of m.functions) {
    if (m.functionContractVersion === 1)
      assert(
        f.platform && Array.isArray(f.secrets),
        "FUNCTION_METADATA_REQUIRED",
      );
    if (m.releasePolicyHash || m.functionContractVersion === 1) {
      validateRuntimeContract(f.runtime, f.id);
      validateBuildIdentity(f.buildServiceAccount);
    }
    assert(
      /^[A-Za-z][A-Za-z0-9_-]{0,62}$/.test(f.id) && f.region === "us-central1",
      "UNEXPECTED_FUNCTION",
    );
    assert(!names.has(f.id), "DUPLICATE_FUNCTION");
    names.add(f.id);
  }
  assert(m.payloadHash === payloadDigest(m), "INVALID_PAYLOAD_HASH");
}
export async function verifyCandidate(
  root = candidateDir(),
  revision = process.env.GITHUB_SHA,
) {
  let m;
  try {
    m = JSON.parse(await readFile(path.join(root, "manifest.json"), "utf8"));
  } catch {
    throw new Error("CANDIDATE_MANIFEST_REQUIRED");
  }
  validateManifest(m);
  assert(!revision || revision === m.revision, "REVISION_MISMATCH");
  const actual = (await inventory(root)).filter(
    (row) => row.path !== "manifest.json",
  );
  assert(canonical(actual) === canonical(m.files), "ARTIFACT_INTEGRITY_FAILED");
  return m;
}
export function validateReadiness(r, m, now = Date.now()) {
  validateManifest(m);
  assert(
    r?.schemaVersion === 1 &&
      r.project === PROJECT &&
      r.payloadHash === m.payloadHash,
    "READINESS_BINDING_REQUIRED",
  );
  const expiry = Date.parse(r.expiresAt),
    issued = Date.parse(r.issuedAt);
  assert(
    Number.isFinite(expiry) &&
      Number.isFinite(issued) &&
      issued <= now &&
      expiry > now &&
      expiry - issued <= 7 * 86400000,
    "READINESS_EXPIRED_OR_INVALID",
  );
  assert(
    typeof r.approvedBy === "string" && r.approvedBy.trim().length > 0,
    "READINESS_APPROVAL_REQUIRED",
  );
  for (const name of REQUIRED_CHECKS) {
    const check = r.checks?.[name];
    assert(
      check?.status === "PASSED" &&
        typeof check.evidence === "string" &&
        /^https:\/\//.test(check.evidence),
      `READINESS_${name.toUpperCase()}_REQUIRED`,
    );
  }
  assert(
    r.runner?.sourceHash === m.runnerSourceHash &&
      r.runner.provider === "vercel-sandbox" &&
      r.runner.sdkVersion === "3.8.0" &&
      /^team_[A-Za-z0-9_-]{1,100}$/.test(r.runner.teamId) &&
      /^prj_[A-Za-z0-9_-]{1,100}$/.test(r.runner.projectId) &&
      /^[a-f0-9]{64}$/.test(r.runner.imageDigest) &&
      Date.parse(r.runner.qualifiedUntil) >= expiry,
    "QUALIFIED_RUNNER_REQUIRED",
  );
  assert(
    Array.isArray(r.requiredSecrets) &&
      r.requiredSecrets.every((name) => /^[A-Z][A-Z0-9_]{0,99}$/.test(name)),
    "INVALID_SECRET_INVENTORY",
  );
  if (m.functionContractVersion === 1) validateSecretReadiness(r, m.functions);
  assert(
    Array.isArray(r.requiredServices) &&
      r.requiredServices.length > 0 &&
      r.requiredServices.every((name) =>
        /^[a-z][a-z0-9]+\.googleapis\.com$/.test(name),
      ),
    "INVALID_SERVICE_INVENTORY",
  );
  assert(
    /^https:\/\/[a-z0-9-]+\.(firebaseio\.com|[a-z0-9-]+\.firebasedatabase\.app)$/.test(
      r.databaseUrl,
    ),
    "INVALID_DATABASE_TARGET",
  );
  assert(
    /^[a-z0-9_.-]+\.appspot\.com$|^[a-z0-9_.-]+\.firebasestorage\.app$/.test(
      r.storageBucket,
    ),
    "INVALID_STORAGE_TARGET",
  );
  return r;
}
// Persist INTENT before remote mutation. Timeout/crash cannot become success.
export async function runStages(stages, state, persist) {
  for (const [component, action] of stages) {
    state.steps.push({
      component,
      status: "INTENT",
      at: new Date().toISOString(),
    });
    await persist(state);
    const row = state.steps.at(-1);
    try {
      row.result = await action();
      row.status = "VERIFIED";
      await persist(state);
    } catch (error) {
      row.status = "UNKNOWN_OR_FAILED";
      row.code = safeCode(error);
      state.status = "FAILED";
      await persist(state);
      throw error;
    }
  }
}
export function safeCode(error) {
  return /^[A-Z][A-Z0-9_]{1,100}$/.test(error?.message ?? "")
    ? error.message
    : "RELEASE_OPERATION_FAILED";
}
