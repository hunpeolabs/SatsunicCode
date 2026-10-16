import activation from "./function-environment.cjs";
import {
  validateHostingInventory,
  validateManagedHosting,
  MANAGED_HOSTING_PATHS,
} from "./hosting-inventory.mjs";
import { classifyFirebaseFailure } from "./cli-error.mjs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, writeFile, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { GoogleAuth } from "google-auth-library";
import { PROJECT, assert, canonical, sha256 } from "./core.mjs";
import { validateRuntimeReadback, validateBuildIdentity } from "./runtime.mjs";
import { profileProgressReadback } from "./profile-progress.mjs";
import { createFullRunnerReadback } from "./runner-readback.mjs";
import { LAB_PATH, verifyLabResponse } from "./lab-artifact.mjs";
import {
  validateFunctionMetadata,
  validateSecretReadiness,
  validateSecretReadback,
  validateAuthReadback,
} from "./growth-contract.mjs";

const exec = promisify(execFile);
const auth = new GoogleAuth({
  scopes: [
    "https://www.googleapis.com/auth/cloud-platform",
    "https://www.googleapis.com/auth/firebase",
    "https://www.googleapis.com/auth/firebase.database",
    "https://www.googleapis.com/auth/userinfo.email",
  ],
});
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
export function assertQualificationReadOnly(
  method = "GET",
  body,
  env = process.env,
) {
  if (env.RELEASE_STAGE === "qualify-bootstrap")
    assert(
      method === "GET" && body === undefined,
      "QUALIFICATION_NON_GET_FORBIDDEN",
    );
}
export async function qualificationReadIdentity(
  env = process.env,
  clientPort = () => auth.getClient(),
) {
  assert(
    env.RELEASE_STAGE === "qualify-bootstrap" &&
      [
        "release-deployer@satsuniccode.iam.gserviceaccount.com",
        "release-qualifier@satsuniccode.iam.gserviceaccount.com",
      ].includes(env.RELEASE_QUALIFICATION_READER),
    "QUALIFICATION_READER_REQUIRED",
  );
  const client = await clientPort();
  assert(
    client.getServiceAccountEmail?.() === env.RELEASE_QUALIFICATION_READER,
    "QUALIFICATION_READER_IDENTITY_MISMATCH",
  );
  return env.RELEASE_QUALIFICATION_READER;
}
export async function request(url, options = {}) {
  assertQualificationReadOnly(options.method ?? "GET", options.body);
  if (process.env.RELEASE_STAGE === "qualify-bootstrap")
    await qualificationReadIdentity();
  return providerTransport(url, options);
}
export async function managedSigningRequest(url, options = {}) {
  assert(
    /^https:\/\/cloudkms\.googleapis\.com\/v1\/projects\/satsuniccode\/locations\/asia-southeast1\/keyRings\/production-release\/cryptoKeys\/readiness\/cryptoKeyVersions\/[1-9][0-9]*:asymmetricSign$/.test(
      url,
    ) &&
      options.method === "POST" &&
      canonical(Object.keys(options).sort()) ===
        canonical(["body", "method"]) &&
      canonical(Object.keys(options.body ?? {}).sort()) ===
        canonical(["digest", "digestCrc32c"]) &&
      canonical(Object.keys(options.body?.digest ?? {})) ===
        canonical(["sha256"]) &&
      /^[A-Za-z0-9+/]{43}=$/.test(options.body.digest.sha256) &&
      /^[0-9]{1,10}$/.test(String(options.body.digestCrc32c)),
    "MANAGED_SIGNING_REQUEST_INVALID",
  );
  const client = await auth.getClient();
  assert(
    client.getServiceAccountEmail?.() ===
      "release-signer@satsuniccode.iam.gserviceaccount.com",
    "MANAGED_SIGNER_IDENTITY_REQUIRED",
  );
  return providerTransport(url, options);
}
async function providerTransport(
  url,
  { method = "GET", body, binary = false, maxBytes = 32 * 1024 * 1024 } = {},
) {
  const parsed = new URL(url);
  assert(
    parsed.protocol === "https:" &&
      (/^[a-z][a-z0-9]+\.googleapis\.com$/.test(parsed.hostname) ||
        /\.(firebaseio\.com|firebasedatabase\.app)$/.test(parsed.hostname)),
    "UNSAFE_PROVIDER_URL",
  );
  try {
    const token = await auth.getAccessToken();
    assert(token, "CLOUD_CREDENTIALS_REQUIRED");
    const response = await fetch(url, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "x-goog-user-project": PROJECT,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    assert(response.ok, `PROVIDER_HTTP_${response.status}`);
    if (!binary) return await response.json();
    assert(
      Number.isSafeInteger(maxBytes) &&
        maxBytes > 0 &&
        maxBytes <= 32 * 1024 * 1024,
      "PROVIDER_RESPONSE_LIMIT_INVALID",
    );
    const reader = response.body.getReader(),
      chunks = [];
    let total = 0;
    try {
      while (true) {
        const row = await reader.read();
        if (row.done) break;
        total += row.value.byteLength;
        assert(total <= maxBytes, "PROVIDER_RESPONSE_LIMIT");
        chunks.push(Buffer.from(row.value));
      }
      return Buffer.concat(chunks, total);
    } finally {
      await reader.cancel().catch(() => {});
    }
  } catch (error) {
    if (/^[A-Z][A-Z0-9_]{1,100}$/.test(error?.message ?? "")) throw error;
    throw new Error("PROVIDER_REQUEST_FAILED");
  }
}
export async function listAll(url, key) {
  const values = [];
  for (let page = 0, token = ""; page < 100; page++) {
    const next = new URL(url);
    if (token) next.searchParams.set("pageToken", token);
    const result = await request(next.href);
    values.push(...(result[key] ?? []));
    if (!result.nextPageToken) return values;
    token = result.nextPageToken;
  }
  throw new Error("PROVIDER_PAGINATION_LIMIT");
}
export async function waitFor(observe, accept, attempts = 120, pause = delay) {
  for (let i = 0; i < attempts; i++) {
    const result = await observe();
    if (accept(result)) return result;
    await pause(10000);
  }
  throw new Error("PROVIDER_READINESS_TIMEOUT");
}
export async function waitOperation(operation) {
  if (!operation.name || operation.done) {
    assert(!operation.error, "PROVIDER_OPERATION_FAILED");
    return;
  }
  const result = await waitFor(
    () => request(`https://firestore.googleapis.com/v1/${operation.name}`),
    (row) => row.done === true,
  );
  assert(!result.error, "PROVIDER_OPERATION_FAILED");
}
export const indexKey = (index) =>
  canonical({
    collectionGroup:
      index.collectionGroup ??
      index.name?.split("/collectionGroups/")[1]?.split("/")[0],
    queryScope: index.queryScope,
    fields: index.fields
      .filter((field) => field.fieldPath !== "__name__")
      .map(({ fieldPath, order, arrayConfig, vectorConfig }) => ({
        fieldPath,
        ...(order && { order }),
        ...(arrayConfig && { arrayConfig }),
        ...(vectorConfig && { vectorConfig }),
      })),
  });
const fsBase = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)`;

export async function deployIndexes(root) {
  const spec = JSON.parse(
    await readFile(path.join(root, "firestore.indexes.json"), "utf8"),
  );
  const existing = await listAll(
    `${fsBase}/collectionGroups/-/indexes`,
    "indexes",
  );
  for (const desired of spec.indexes) {
    const known = existing.find((row) => indexKey(row) === indexKey(desired));
    if (!known) {
      const body = { queryScope: desired.queryScope, fields: desired.fields };
      await waitOperation(
        await request(
          `${fsBase}/collectionGroups/${encodeURIComponent(desired.collectionGroup)}/indexes`,
          { method: "POST", body },
        ),
      );
    }
  }
  for (const field of spec.fieldOverrides ?? []) {
    const url = `${fsBase}/collectionGroups/${encodeURIComponent(field.collectionGroup)}/fields/${encodeURIComponent(field.fieldPath)}`;
    const current = await request(url);
    if (
      canonical(current.indexConfig?.indexes ?? []) !== canonical(field.indexes)
    )
      await waitOperation(
        await request(`${url}?updateMask=indexConfig`, {
          method: "PATCH",
          body: { name: current.name, indexConfig: { indexes: field.indexes } },
        }),
      );
  }
  await verifyIndexes(root);
  return {
    indexes: spec.indexes.length,
    fieldOverrides: spec.fieldOverrides?.length ?? 0,
    deletedIndexes: 0,
  };
}
export async function verifyIndexes(root) {
  const spec = JSON.parse(
    await readFile(path.join(root, "firestore.indexes.json"), "utf8"),
  );
  await waitFor(
    async () => listAll(`${fsBase}/collectionGroups/-/indexes`, "indexes"),
    (rows) =>
      spec.indexes.every((index) =>
        rows.some(
          (row) => indexKey(row) === indexKey(index) && row.state === "READY",
        ),
      ),
  );
  for (const field of spec.fieldOverrides ?? []) {
    const observed = await request(
      `${fsBase}/collectionGroups/${encodeURIComponent(field.collectionGroup)}/fields/${encodeURIComponent(field.fieldPath)}`,
    );
    assert(
      canonical(observed.indexConfig?.indexes ?? []) ===
        canonical(field.indexes),
      "FIELD_INDEX_READBACK_MISMATCH",
    );
  }
}
export async function ruleRelease(service) {
  return request(
    `https://firebaserules.googleapis.com/v1/projects/${PROJECT}/releases/${service}`,
  );
}
export async function verifyRule(service, file) {
  const release = await ruleRelease(service);
  const ruleset = await request(
    `https://firebaserules.googleapis.com/v1/${release.rulesetName}`,
  );
  const expected = await readFile(file, "utf8");
  assert(
    ruleset.source?.files?.some((row) => row.content === expected),
    "RULES_READBACK_MISMATCH",
  );
  return { ruleset: release.rulesetName, sourceHash: sha256(expected) };
}
export async function currentHosting() {
  const releases = await request(
    `https://firebasehosting.googleapis.com/v1beta1/sites/${PROJECT}/releases?pageSize=1`,
  );
  const current = releases.releases?.[0];
  assert(
    current?.version?.name && current.type !== "SITE_DISABLE",
    "PREVIOUS_HOSTING_REQUIRED",
  );
  return current.version.name;
}
export function publishedHostingFiles(m) {
  return m.files.filter(
    (row) =>
      row.path.startsWith("hosting/") &&
      row.path !== "hosting/discovery-shell.json",
  );
}
export async function verifyHosting(m, origin = `https://${PROJECT}.web.app`) {
  return verifyHostingFiles(publishedHostingFiles(m), m.revision, origin);
}
export async function verifyHostingFiles(
  expected,
  revision,
  origin = `https://${PROJECT}.web.app`,
) {
  assert(
    [`https://${PROJECT}.web.app`, "https://feedcode.me"].includes(origin),
    "UNAPPROVED_PUBLIC_HOSTING_ORIGIN",
  );
  const version = await currentHosting();
  const files = await listAll(
    `https://firebasehosting.googleapis.com/v1beta1/${version}/files?pageSize=1000`,
    "files",
  );
  validateHostingInventory(files, expected);
  for (const row of expected) {
    const file = row.path.slice("hosting/".length);
    assert(
      files.some((item) => item.path === `/${file}` || item.path === file),
      "HOSTING_FILE_MISSING",
    );
    const url = `${origin}/${file.split("/").map(encodeURIComponent).join("/")}?release=${revision}`;
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(30000),
      headers: { "Cache-Control": "no-cache" },
    });
    const bytes = Buffer.from(await response.arrayBuffer());
    assert(
      response.ok && sha256(bytes) === row.sha256,
      "HOSTING_ASSET_MISMATCH",
    );
    if (file === LAB_PATH)
      verifyLabResponse(
        bytes,
        response.headers.get("content-type"),
        row.sha256,
      );
  }
  const managed = await Promise.all(
    ["__/firebase/init.json", "__/firebase/init.js"].map(async (name) => {
      const response = await fetch(origin + "/" + name, {
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        headers: { "Cache-Control": "no-cache" },
      });
      assert(response.ok, "HOSTING_MANAGED_FETCH_FAILED");
      const bytes = Buffer.from(await response.arrayBuffer());
      assert(bytes.length <= 16384, "HOSTING_MANAGED_RESPONSE_TOO_LARGE");
      return bytes;
    }),
  );
  const managedConfig = validateManagedHosting(managed[0], managed[1]);
  return {
    version,
    assets: expected.length,
    managedAssets: MANAGED_HOSTING_PATHS.length,
    managedConfig,
  };
}
export async function verifyFunctions(
  m,
  root,
  readiness = { requiredSecrets: [] },
) {
  const versions =
    m.functionContractVersion === 1
      ? validateSecretReadiness(readiness, m.functions)
      : {};
  const runtime = m.productionConfigHash
    ? Object.fromEntries(
        (await readFile(path.join(root, "runtime/backend.env"), "utf8"))
          .trimEnd()
          .split("\n")
          .map((line) => {
            const equals = line.indexOf("=");
            assert(equals > 0, "INVALID_RUNTIME_ENV");
            return [line.slice(0, equals), line.slice(equals + 1)];
          }),
      )
    : {};
  const functions = await listAll(
    `https://cloudfunctions.googleapis.com/v2/projects/${PROJECT}/locations/us-central1/functions?pageSize=100`,
    "functions",
  );
  const authFunctions = m.functions.some((f) => f.platform === "gcfv1")
    ? await listAll(
        `https://cloudfunctions.googleapis.com/v1/projects/${PROJECT}/locations/us-central1/functions?pageSize=100`,
        "functions",
      )
    : [];
  const profileProgress = m.productionConfigHash
    ? profileProgressReadback(functions, m.functions, runtime)
    : null;
  const temp = await mkdtemp(path.join(os.tmpdir(), "release-source-"));
  const archives = new Map(),
    results = [];
  try {
    for (const expected of m.functions) {
      validateFunctionMetadata(expected);
      const gen1 = expected.platform === "gcfv1";
      const f = (gen1 ? authFunctions : functions).find(
        (row) =>
          row.name ===
          `projects/${PROJECT}/locations/${expected.region}/functions/${expected.id}`,
      );
      if (gen1) validateAuthReadback(f, expected);
      else {
        assert(f?.environment !== "GEN_1", "FUNCTION_GENERATION_MISMATCH");
        assert(
          f?.state === "ACTIVE" &&
            f.buildConfig?.runtime === "nodejs22" &&
            f.serviceConfig?.revision,
          "FUNCTION_NOT_ACTIVE",
        );
        validateRuntimeReadback(f.serviceConfig, expected.runtime, expected.id);
        if (m.functionContractVersion === 1)
          assert(
            f.buildConfig.entryPoint === expected.id,
            "FUNCTION_ENTRYPOINT_MISMATCH",
          );
      }
      validateBuildIdentity(expected.buildServiceAccount);
      assert(
        [
          expected.buildServiceAccount,
          expected.buildServiceAccount.replace(
            "projects/satsuniccode/",
            "projects/295420145391/",
          ),
        ].includes(gen1 ? f.buildServiceAccount : f.buildConfig.serviceAccount),
        "FUNCTION_BUILD_IDENTITY_MISMATCH",
      );
      const desiredEnvironment = expected.environmentVariables ?? runtime;
      if (expected.environmentVariables)
        assert(
          canonical(desiredEnvironment) ===
            canonical(activation.functionEnvironment(expected.id, runtime)),
          "UNREVIEWED_FUNCTION_ENVIRONMENT",
        );
      activation.validateDsaRuntimeReadback(
        desiredEnvironment,
        gen1 ? f.environmentVariables : f.serviceConfig?.environmentVariables,
      );
      assert(
        Object.entries(desiredEnvironment)
          .filter(([key]) => !activation.DSA_RUNTIME_KEYS.includes(key))
          .every(
            ([key, value]) =>
              (gen1 ? f.environmentVariables : f.serviceConfig?.environmentVariables)?.[key] === value,
          ),
        "FUNCTION_RUNTIME_CONFIG_MISMATCH",
      );
      if (expected.secrets !== undefined)
        validateSecretReadback(
          (gen1
            ? f.secretEnvironmentVariables
            : f.serviceConfig?.secretEnvironmentVariables) ?? [],
          expected,
          versions,
        );
      const source = gen1
        ? { function: f.name, versionId: f.versionId }
        : f.buildConfig?.sourceProvenance?.resolvedStorageSource;
      assert(
        gen1 || (source?.bucket && source.object && source.generation),
        "FUNCTION_SOURCE_PROVENANCE_REQUIRED",
      );
      const key = canonical(source);
      if (!archives.has(key)) {
        let bytes;
        if (gen1) {
          // Read the exact deployed version, never the moving current version.
          const download = await request(
            `https://cloudfunctions.googleapis.com/v1/${f.name}:generateDownloadUrl`,
            { method: "POST", body: { versionId: f.versionId } },
          );
          let url;
          try {
            url = new URL(download.downloadUrl);
          } catch {
            throw new Error("UNSAFE_FUNCTION_SOURCE_URL");
          }
          assert(
            url.protocol === "https:" &&
              url.hostname === "storage.googleapis.com" &&
              !url.username &&
              !url.password &&
              !url.port &&
              !url.hash,
            "UNSAFE_FUNCTION_SOURCE_URL",
          );
          try {
            const response = await fetch(url.href, {
              redirect: "error",
              signal: AbortSignal.timeout(30000),
            });
            assert(response.ok, "FUNCTION_SOURCE_DOWNLOAD_FAILED");
            bytes = Buffer.from(await response.arrayBuffer());
          } catch {
            throw new Error("FUNCTION_SOURCE_DOWNLOAD_FAILED");
          }
        } else
          bytes = await request(
            `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(source.bucket)}/o/${encodeURIComponent(source.object)}?alt=media&generation=${source.generation}`,
            { binary: true },
          );
        const zip = path.join(temp, `${archives.size}.zip`);
        await writeFile(zip, bytes, { mode: 0o600 });
        const { stdout: listing } = await exec("unzip", ["-Z1", zip], {
          encoding: "utf8",
          maxBuffer: 1024 * 1024,
          timeout: 10000,
        });
        const names = listing
          .split("\n")
          .filter((name) => name && !name.endsWith("/"));
        const desiredNames = m.files
          .filter((row) => row.path.startsWith("functions/"))
          .map((row) => row.path.slice("functions/".length))
          .sort();
        assert(
          canonical(names.sort()) === canonical(desiredNames),
          "FUNCTION_ARCHIVE_INVENTORY_MISMATCH",
        );
        for (const row of m.files.filter((row) =>
          row.path.startsWith("functions/"),
        )) {
          const name = row.path.slice("functions/".length);
          const { stdout } = await exec("unzip", ["-p", zip, name], {
            encoding: "buffer",
            maxBuffer: 32 * 1024 * 1024,
            timeout: 10000,
          });
          assert(sha256(stdout) === row.sha256, "FUNCTION_SOURCE_MISMATCH");
        }
        archives.set(key, true);
      }
      if (!gen1)
        assert(
          f.serviceConfig?.uri?.startsWith("https://"),
          "FUNCTION_URI_REQUIRED",
        );
      if (gen1) {
        const current = await request(
          `https://cloudfunctions.googleapis.com/v1/${f.name}`,
        );
        assert(
          current.versionId === f.versionId,
          "AUTH_VERSION_CHANGED_DURING_READBACK",
        );
        validateAuthReadback(current, expected);
      }
      results.push({
        id: expected.id,
        revision: gen1 ? f.versionId : f.serviceConfig.revision,
        platform: gen1 ? "gcfv1" : "gcfv2",
        sourceHash: sha256(key),
      });
    }
    return {
      functions: results,
      ...(profileProgress ? { profileProgress } : {}),
    };
  } finally {
    await rm(temp, { recursive: true, force: true });
  }
}
export function firebaseDeployEnvironment(
  env = process.env,
  base = process.cwd(),
) {
  return {
    ...env,
    NODE_OPTIONS: "",
    FIREBASE_CLI_DISABLE_UPDATE_CHECK: "true",
    RELEASE_DIR: path.resolve(
      base,
      env.RELEASE_DIR ?? ".ai-agent-kit/runtime/cicd-full-release-v1/candidate",
    ),
    ...Object.fromEntries(
      [
        "RELEASE_ADMISSION_FILE",
        "RELEASE_ASSESSMENT_FILE",
        "RELEASE_RUNTIME_BINDINGS_FILE",
      ]
        .filter((key) => env[key])
        .map((key) => [key, path.resolve(base, env[key])]),
    ),
  };
}
export function firebaseDeployTimeout(deadline, now = Date.now()) {
  if (deadline === undefined) return 35 * 60 * 1000;
  assert(
    Number.isFinite(deadline) && deadline - now > 1000,
    "FIREBASE_EXECUTION_DEADLINE_EXPIRED",
  );
  return Math.min(35 * 60 * 1000, Math.floor(deadline - now));
}
export async function firebaseDeploy(scope, root, options = {}) {
  const timeout = firebaseDeployTimeout(options.deadline);
  const secretVersions = options.secretVersions ?? {};
  // No --force: deletion prompts or unapproved destructive changes must fail.
  try {
    await exec(
      process.execPath,
      [
        ...(scope === "functions"
          ? [
              "--require",
              path.resolve("scripts/release/firebase-build-identity.cjs"),
            ]
          : []),
        path.resolve("node_modules/firebase-tools/lib/bin/firebase.js"),
        "deploy",
        "--project",
        PROJECT,
        "--config",
        path.join(root, "firebase.json"),
        "--only",
        scope,
        "--non-interactive",
      ],
      {
        cwd: root,
        timeout,
        maxBuffer: 8 * 1024 * 1024,
        env: { ...firebaseDeployEnvironment(), RELEASE_SECRET_VERSIONS_JSON: JSON.stringify(secretVersions) },
      },
    );
  } catch (error) {
    throw new Error(classifyFirebaseFailure(error, scope));
  }
}
// Activation requires the independently qualified Vercel receipt/readback adapter.
// A source profile or approved budget alone cannot establish provider readiness.
export async function vercelReadOnlyRequest(relative) {
  assert(
    /^\/v9\/projects\/prj_[A-Za-z0-9_-]+\?teamId=team_[A-Za-z0-9_-]+$|^\/v2\/sandboxes\/[A-Za-z0-9_-]+\?teamId=team_[A-Za-z0-9_-]+&projectId=prj_[A-Za-z0-9_-]+&resume=false$/.test(
      relative,
    ),
    "UNSAFE_VERCEL_READBACK_URL",
  );
  // Explicit short-lived CI credential only. No CLI/OAuth/SDK ambient fallback,
  // token refresh, keychain access or secret-manager payload lookup.
  const token = process.env.VERCEL_SANDBOX_READBACK_TOKEN;
  const expiry = Date.parse(
    process.env.VERCEL_SANDBOX_READBACK_EXPIRES_AT ?? "",
  );
  assert(
    typeof token === "string" &&
      token.length > 0 &&
      Number.isFinite(expiry) &&
      expiry > Date.now() + 30000 &&
      expiry <= Date.now() + 3600000,
    "VERCEL_READBACK_CREDENTIAL_REQUIRED",
  );
  try {
    const response = await fetch(`https://vercel.com/api${relative}`, {
      method: "GET",
      headers: { Authorization: `Bearer ${token}` },
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    assert(response.ok, `VERCEL_READBACK_HTTP_${response.status}`);
    assert(
      response.headers.get("content-type")?.includes("application/json"),
      "VERCEL_READBACK_CONTENT_TYPE",
    );
    const chunks = [];
    let bytes = 0;
    for await (const chunk of response.body ?? []) {
      bytes += chunk.byteLength;
      assert(bytes <= 1048576, "VERCEL_READBACK_TOO_LARGE");
      chunks.push(chunk);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (error) {
    if (/^VERCEL_READBACK_[A-Z0-9_]+$/.test(error?.message ?? "")) throw error;
    throw Error("VERCEL_READBACK_REQUEST_FAILED");
  }
}
export const runnerBinding = createFullRunnerReadback({
  cloudRequest: request,
  vercelRequest: vercelReadOnlyRequest,
});
