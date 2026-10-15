import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdtemp, readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { fileURLToPath } from "node:url";
import { GoogleAuth } from "google-auth-library";
import {
  assert,
  sha256,
  canonical,
  verifyCandidate,
  saveJson,
  safeCode,
} from "./core.mjs";
import { verifyClosedBootstrapRuntime } from "./bootstrap.mjs";
export const APP_REVISION = "8451e68cb0faf896ce95d496a8f281abb124e893",
  PAYLOAD = "6b27deb1a67e4551978a0d55cc16902a21780e739108955750f4d31b52bf66fe",
  ARTIFACT_ID = 11991959885,
  ARTIFACT_DIGEST =
    "1c23630ae94cb00db9ea739063aa563ad782030d7018e75430e661e00b0fb3a4",
  PROOF_RUN = 38773643662,
  IDENTITY = "release-deployer@satsuniccode.iam.gserviceaccount.com";
export const DATABASE =
  "https://satsuniccode-default-rtdb.asia-southeast1.firebasedatabase.app";
export const PERMISSIONS = [
  "firebase.projects.get",
  "serviceusage.services.get",
  "serviceusage.services.list",
  "serviceusage.services.use",
  "firebaserules.rulesets.create",
  "firebaserules.rulesets.get",
  "firebaserules.rulesets.list",
  "firebaserules.rulesets.test",
  "firebaserules.releases.get",
  "firebaserules.releases.list",
  "firebaserules.releases.create",
  "firebaserules.releases.update",
  "firebasedatabase.instances.get",
  "firebasedatabase.instances.list",
  "firebasedatabase.instances.update",
  "firebasehosting.sites.get",
  "firebasehosting.sites.list",
  "firebasehosting.sites.update",
  "firebasestorage.defaultBucket.get",
  "storage.buckets.get",
  "datastore.databases.getMetadata",
].sort();
const RULES_TEST =
    "https://firebaserules.googleapis.com/v1/projects/satsuniccode:test",
  IAM_TEST =
    "https://cloudresourcemanager.googleapis.com/v1/projects/satsuniccode:testIamPermissions";
export const READ_URLS = {
  database: DATABASE + "/.settings/rules.json",
  firestoreRules:
    "https://firebaserules.googleapis.com/v1/projects/satsuniccode/releases/cloud.firestore",
  storageRules:
    "https://firebaserules.googleapis.com/v1/projects/satsuniccode/releases/firebase.storage/satsuniccode.firebasestorage.app",
  site: "https://firebasehosting.googleapis.com/v1beta1/projects/satsuniccode/sites/satsuniccode",
  releases:
    "https://firebasehosting.googleapis.com/v1beta1/sites/satsuniccode/releases?pageSize=1",
  bucket:
    "https://firebasestorage.googleapis.com/v1alpha/projects/satsuniccode/defaultBucket",
  storage:
    "https://storage.googleapis.com/storage/v1/b/satsuniccode.firebasestorage.app?fields=name,projectNumber",
  firestore:
    "https://firestore.googleapis.com/v1/projects/satsuniccode/databases/(default)?fields=name,deleteProtectionState,pointInTimeRecoveryEnablement",
  discovery:
    "https://cloudfunctions.googleapis.com/v2/projects/satsuniccode/locations/us-central1/functions/publicDiscovery",
  run: "https://run.googleapis.com/v2/projects/satsuniccode/locations/us-central1/services/publicdiscovery?fields=name,uid,template(serviceAccount),invokerIamDisabled",
  invoker:
    "https://run.googleapis.com/v2/projects/satsuniccode/locations/us-central1/services/publicdiscovery:getIamPolicy?options.requestedPolicyVersion=3",
};
const execute = promisify(execFile);
export function validateContext(env, admin, main, stage = "verify-components") {
  assert(
    [
      "verify-components",
      "finish-components",
      "verify-public-release",
      "release-public-app",
    ].includes(stage) &&
      env.RELEASE_STAGE === stage &&
      env.GITHUB_WORKFLOW_REF ===
        "phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main" &&
      env.GITHUB_ACTIONS === "true" &&
      env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
      env.GITHUB_REF === "refs/heads/main" &&
      env.GITHUB_REPOSITORY === "phamhungptithcm/SatsunicCode" &&
      /^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? "") &&
      env.APPROVED_OPERATOR_REVISION === env.GITHUB_SHA &&
      main === env.GITHUB_SHA &&
      admin === true,
    "EXACT_MAIN_ADMIN_PREFLIGHT_APPROVAL_REQUIRED",
  );
}
export function validateTransport(url, options, sources) {
  const method = options.method ?? "GET",
    keys = Object.keys(options);
  assert(
    keys.every((k) => ["method", "body"].includes(k)),
    "PREFLIGHT_TRANSPORT_OPTION_DENIED",
  );
  if (method === "GET") {
    assert(
      Object.values(READ_URLS).includes(url) && options.body === undefined,
      "PREFLIGHT_GET_DENIED",
    );
    return true;
  }
  if (method === "POST" && url === RULES_TEST) {
    assert(
      canonical(Object.keys(options.body ?? {})) === canonical(["source"]) &&
        sources.some(
          (s) =>
            canonical(options.body) === canonical({ source: { files: [s] } }),
        ),
      "PREFLIGHT_RULES_TEST_BODY_DENIED",
    );
    return true;
  }
  if (method === "POST" && url === IAM_TEST) {
    assert(
      canonical(options.body) === canonical({ permissions: PERMISSIONS }),
      "PREFLIGHT_IAM_TEST_BODY_DENIED",
    );
    return true;
  }
  if (
    method === "PUT" &&
    url === DATABASE + "/.settings/rules.json?dryRun=true"
  ) {
    assert(
      canonical(options.body) === canonical(sources.database),
      "PREFLIGHT_DATABASE_BODY_DENIED",
    );
    return true;
  }
  throw Error("PREFLIGHT_METHOD_URL_DENIED");
}
function requestPhase(url, options) {
  if (url === RULES_TEST)
    return options.body.source.files[0].name === "firestore.rules"
      ? "RULES_FIRESTORE"
      : "RULES_STORAGE";
  if (url === IAM_TEST) return "IAM_PERMISSIONS";
  if (url === DATABASE + "/.settings/rules.json?dryRun=true")
    return "DATABASE_DRYRUN";
  const phases = {
    database: "DATABASE_BASELINE",
    firestoreRules: "FIRESTORE_RULES_BASELINE",
    storageRules: "STORAGE_RULES_BASELINE",
    site: "HOSTING_SITE",
    releases: "HOSTING_RELEASES",
    bucket: "STORAGE_BUCKET",
    storage: "STORAGE_METADATA",
    firestore: "FIRESTORE_METADATA",
    discovery: "PUBLIC_DISCOVERY",
    run: "PUBLIC_DISCOVERY_RUN",
    invoker: "PUBLIC_DISCOVERY_INVOKER",
  };
  return phases[Object.keys(READ_URLS).find((k) => READ_URLS[k] === url)];
}
export function createTransport(sources, clientPort, fetchPort = fetch) {
  return async (url, options = {}) => {
    validateTransport(url, options, sources);
    const client = await clientPort();
    assert(
      client.getServiceAccountEmail?.() === IDENTITY,
      "PREFLIGHT_ACTUAL_IDENTITY_MISMATCH",
    );
    const token = await client.getAccessToken();
    const accessToken = typeof token === "string" ? token : token?.token;
    assert(
      typeof accessToken === "string" && accessToken.length > 0,
      "PREFLIGHT_TOKEN_REQUIRED",
    );
    const response = await fetchPort(url, {
      method: options.method ?? "GET",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
        "x-goog-user-project": "satsuniccode",
      },
      body:
        options.body === undefined ? undefined : JSON.stringify(options.body),
      redirect: "error",
      signal: AbortSignal.timeout(30000),
    });
    assert(
      response.ok,
      "PREFLIGHT_" + requestPhase(url, options) + "_HTTP_" + response.status,
    );
    const chunks = [];
    let size = 0;
    const reader = response.body?.getReader();
    if (reader)
      try {
        while (true) {
          const row = await reader.read();
          if (row.done) break;
          size += row.value.byteLength;
          assert(size <= 4 * 1024 * 1024, "PREFLIGHT_RESPONSE_TOO_LARGE");
          chunks.push(Buffer.from(row.value));
        }
      } finally {
        await reader.cancel().catch(() => {});
      }
    const bytes = Buffer.concat(chunks);
    return { bytes, json: () => JSON.parse(bytes.toString()) };
  };
}
export async function candidateSources(root, m) {
  const sources = [];
  for (const name of ["firestore.rules", "storage.rules"]) {
    const bytes = await readFile(path.join(root, name));
    assert(
      m.files.some((f) => f.path === name && f.sha256 === sha256(bytes)),
      "PREFLIGHT_RULES_SOURCE_HASH_MISMATCH",
    );
    sources.push({ name, content: bytes.toString() });
  }
  const bytes = await readFile(path.join(root, "database.rules.json"));
  assert(
    m.files.some(
      (f) => f.path === "database.rules.json" && f.sha256 === sha256(bytes),
    ),
    "PREFLIGHT_DATABASE_SOURCE_HASH_MISMATCH",
  );
  sources.database = JSON.parse(bytes);
  return sources;
}
export const PUBLISHED_COMPONENT_BASELINE = "published-closed-rules-v1";
const COMPONENT_BASELINES = Object.freeze({
  historical: {
    hosting: "sites/satsuniccode/versions/34248b5bc8bc5415",
    database:
      "05c29e1d3198e68b33d9931086890252dc2ae5e0a97c5e241756865a74456ea7",
  },
  [PUBLISHED_COMPONENT_BASELINE]: {
    hosting: "sites/satsuniccode/versions/0e8c0794535f39b0",
    database:
      "92a6903ac6ba7a85ea7a99a80ef3be90c990a11061a7d03d2d712223f0127b7f",
  },
});
export async function validateComponents(
  root,
  m,
  transport,
  expectedHosting = "sites/satsuniccode/versions/34248b5bc8bc5415",
  baselineProfile = "historical",
) {
  const baseline = COMPONENT_BASELINES[baselineProfile];
  assert(
    Object.hasOwn(COMPONENT_BASELINES, baselineProfile) &&
      baseline.hosting === expectedHosting,
    "PREFLIGHT_UNREVIEWED_COMPONENT_BASELINE",
  );
  const results = [];
  const read = async (k) => (await transport(READ_URLS[k])).json();
  const required = (
    await transport(IAM_TEST, {
      method: "POST",
      body: { permissions: PERMISSIONS },
    })
  ).json();
  assert(
    canonical([...required.permissions].sort()) === canonical(PERMISSIONS),
    "PREFLIGHT_EFFECTIVE_PERMISSION_MISSING",
  );
  results.push({
    component: "permissions",
    status: "PASS",
    count: PERMISSIONS.length,
  });
  const sources = await candidateSources(root, m);
  for (const source of sources) {
    const result = (
      await transport(RULES_TEST, {
        method: "POST",
        body: { source: { files: [source] } },
      })
    ).json();
    assert(
      !(result.issues ?? []).some((i) => i.severity === "ERROR"),
      "PREFLIGHT_RULES_COMPILER_ERROR",
    );
    results.push({
      component: source.name,
      status: "PASS",
      sha256: sha256(source.content),
      warnings: (result.issues ?? []).filter((i) => i.severity === "WARNING")
        .length,
    });
  }
  const rulesBefore = await Promise.all(
    ["firestoreRules", "storageRules"].map(read),
  );
  assert(
    rulesBefore[0].rulesetName ===
      "projects/satsuniccode/rulesets/972f7b6b-4dad-4348-9e25-1d236b5087ef" &&
      rulesBefore[1].rulesetName ===
        "projects/satsuniccode/rulesets/f7768bec-30bb-453b-adac-754008d049bd",
    "PREFLIGHT_RULES_RELEASE_DRIFT",
  );
  const before = (await transport(READ_URLS.database)).bytes;
  assert(
    sha256(before) === baseline.database,
    "PREFLIGHT_DATABASE_BASELINE_DRIFT",
  );
  if (baselineProfile === PUBLISHED_COMPONENT_BASELINE)
    assert(
      canonical(JSON.parse(before.toString())) === canonical(sources.database),
      "PREFLIGHT_DATABASE_SOURCE_MISMATCH",
    );
  await transport(DATABASE + "/.settings/rules.json?dryRun=true", {
    method: "PUT",
    body: sources.database,
  });
  const after = (await transport(READ_URLS.database)).bytes;
  assert(
    sha256(before) === sha256(after),
    "PREFLIGHT_DATABASE_BASELINE_CHANGED",
  );
  results.push({
    component: "database-rules",
    status: "PASS",
    beforeSha256: sha256(before),
    afterSha256: sha256(after),
  });
  const [site, bucket, storage, db, f, run, policy, releases] =
    await Promise.all(
      [
        "site",
        "bucket",
        "storage",
        "firestore",
        "discovery",
        "run",
        "invoker",
        "releases",
      ].map(read),
    );
  assert(
    site.name?.replace("projects/295420145391/", "projects/satsuniccode/") ===
      "projects/satsuniccode/sites/satsuniccode" &&
      site.defaultUrl === "https://satsuniccode.web.app",
    "PREFLIGHT_HOSTING_SITE_MISMATCH",
  );
  assert(
    bucket.bucket?.name ===
      "projects/satsuniccode/buckets/satsuniccode.firebasestorage.app" &&
      storage.name === "satsuniccode.firebasestorage.app" &&
      String(storage.projectNumber) === "295420145391",
    "PREFLIGHT_STORAGE_TARGET_MISMATCH",
  );
  assert(
    db.deleteProtectionState === "DELETE_PROTECTION_ENABLED" &&
      db.pointInTimeRecoveryEnablement === "POINT_IN_TIME_RECOVERY_ENABLED",
    "PREFLIGHT_DATABASE_PROTECTION_MISMATCH",
  );
  assert(
    f.name?.replace("projects/295420145391/", "projects/satsuniccode/") ===
      "projects/satsuniccode/locations/us-central1/functions/publicDiscovery" &&
      f.serviceConfig?.service?.replace(
        "projects/295420145391/",
        "projects/satsuniccode/",
      ) ===
        "projects/satsuniccode/locations/us-central1/services/publicdiscovery" &&
      run.name?.replace("projects/295420145391/", "projects/satsuniccode/") ===
        "projects/satsuniccode/locations/us-central1/services/publicdiscovery" &&
      f.buildConfig?.runtime === "nodejs22" &&
      f.state === "ACTIVE" &&
      f.buildConfig?.entryPoint === "publicDiscovery" &&
      f.serviceConfig?.serviceAccountEmail ===
        "release-runtime@satsuniccode.iam.gserviceaccount.com" &&
      run.uid &&
      run.invokerIamDisabled !== true &&
      run.template?.serviceAccount === f.serviceConfig.serviceAccountEmail &&
      policy.bindings?.some(
        (b) =>
          b.role === "roles/run.invoker" &&
          !b.condition &&
          b.members.includes("allUsers"),
      ),
    "PREFLIGHT_PUBLIC_DISCOVERY_NOT_READY",
  );
  const cfg = JSON.parse(await readFile(path.join(root, "firebase.json")));
  assert(
    canonical(cfg.hosting.ignore) ===
      canonical([
        "firebase.json",
        "**/.*",
        "**/node_modules/**",
        "discovery-shell.json",
      ]),
    "PREFLIGHT_HOSTING_PUBLISH_IGNORE_MISMATCH",
  );
  assert(
    cfg.hosting.public === "hosting" &&
      cfg.hosting.rewrites.length === 1 &&
      cfg.hosting.rewrites[0].source === "**" &&
      cfg.hosting.rewrites[0].function?.functionId === "publicDiscovery" &&
      cfg.hosting.rewrites[0].function.region === "us-central1" &&
      !cfg.hosting.rewrites[0].function.pinTag,
    "PREFLIGHT_HOSTING_REWRITE_MISMATCH",
  );
  assert(
    releases.releases?.[0]?.version?.name === expectedHosting,
    "PREFLIGHT_HOSTING_BASELINE_DRIFT",
  );
  results.push({
    component: "hosting",
    status: "PASS",
    previousVersion: releases.releases?.[0]?.version?.name,
    discoveryUid: run.uid,
    assetCount: m.files.filter((x) => x.path.startsWith("hosting/")).length,
  });
  return results;
}
export async function precheck(stage = "verify-components") {
  const env = process.env;
  const gh = async (endpoint) =>
    JSON.parse(
      (
        await execute("gh", ["api", endpoint], {
          encoding: "utf8",
          timeout: 30000,
          maxBuffer: 1048576,
        })
      ).stdout,
    );
  const [permission, main] = await Promise.all([
    gh(
      `repos/phamhungptithcm/SatsunicCode/collaborators/${encodeURIComponent(env.GITHUB_ACTOR)}/permission`,
    ),
    gh("repos/phamhungptithcm/SatsunicCode/git/ref/heads/main"),
  ]);
  validateContext(
    env,
    permission.permission === "admin",
    main.object.sha,
    stage,
  );
  const run = await gh(
    `repos/phamhungptithcm/SatsunicCode/actions/runs/${PROOF_RUN}`,
  );
  assert(
    run.status === "completed" &&
      run.conclusion === "success" &&
      run.head_sha === APP_REVISION &&
      run.run_attempt === 1 &&
      run.head_branch === "main" &&
      run.event === "workflow_dispatch" &&
      run.path === ".github/workflows/release.yml" &&
      run.repository?.id === 1403508327,
    "PREFLIGHT_SOURCE_RUN_MISMATCH",
  );
  const artifact = await gh(
    `repos/phamhungptithcm/SatsunicCode/actions/artifacts/${ARTIFACT_ID}`,
  );
  assert(
    artifact.name === `candidate-${APP_REVISION}-1` &&
      Number.isSafeInteger(artifact.size_in_bytes) &&
      artifact.size_in_bytes > 0 &&
      artifact.workflow_run?.id === PROOF_RUN &&
      artifact.workflow_run.head_sha === APP_REVISION &&
      artifact.digest === "sha256:" + ARTIFACT_DIGEST &&
      !artifact.expired &&
      artifact.size_in_bytes < 16 * 1024 * 1024,
    "PREFLIGHT_ARTIFACT_METADATA_MISMATCH",
  );
  const { stdout: zip } = await execute(
    "gh",
    [
      "api",
      `repos/phamhungptithcm/SatsunicCode/actions/artifacts/${ARTIFACT_ID}/zip`,
    ],
    { encoding: "buffer", timeout: 30000, maxBuffer: 16 * 1024 * 1024 },
  );
  assert(sha256(zip) === ARTIFACT_DIGEST, "PREFLIGHT_ARTIFACT_ZIP_MISMATCH");
  const temp = await mkdtemp(path.join(os.tmpdir(), "component-source-"));
  await writeFile(path.join(temp, "candidate.zip"), zip, { mode: 0o600 });
  const { stdout: list } = await execute(
    "unzip",
    ["-Z1", path.join(temp, "candidate.zip")],
    { encoding: "utf8", maxBuffer: 131072 },
  );
  const names = list.trim().split("\n");
  assert(
    names.length < 1000 &&
      new Set(names).size === names.length &&
      names.every(
        (n) =>
          !n.startsWith("/") &&
          !n.includes("\\") &&
          !n.split("/").some((p) => p === ".." || p === ".") &&
          !/[\u0000-\u001f]/.test(n),
      ),
    "PREFLIGHT_ARCHIVE_NAMES_INVALID",
  );
  const target = path.join(temp, "candidate");
  await mkdir(target);
  await execute("unzip", [
    "-q",
    path.join(temp, "candidate.zip"),
    "-d",
    target,
  ]);
  const m = await verifyCandidate(target, APP_REVISION);
  assert(
    m.payloadHash === PAYLOAD &&
      m.files.length === 266 &&
      m.functions.length === 76,
    "PREFLIGHT_PAYLOAD_MISMATCH",
  );
  await verifyClosedBootstrapRuntime(target);
  await saveJson(path.join(env.PREFLIGHT_EVIDENCE_DIR, "preauth.json"), {
    stage,
    operatorRevision: env.GITHUB_SHA,
    applicationRevision: APP_REVISION,
    artifactId: ARTIFACT_ID,
    artifactDigest: ARTIFACT_DIGEST,
    payloadHash: PAYLOAD,
    adminVerified: true,
  });
  await writeFile(env.GITHUB_OUTPUT, `candidate=${target}\n`, { flag: "a" });
  return { candidate: target, manifest: m };
}
async function main() {
  const dir = process.env.PREFLIGHT_EVIDENCE_DIR;
  await mkdir(dir, { recursive: true });
  if (process.argv[2] === "precheck") return precheck();
  let result = {
    status: "BLOCKED",
    operatorRevision: process.env.GITHUB_SHA,
    applicationRevision: APP_REVISION,
    payloadHash: PAYLOAD,
    resourceMutations: 0,
  };
  try {
    const pre = JSON.parse(await readFile(path.join(dir, "preauth.json")));
    assert(
      pre.operatorRevision === process.env.GITHUB_SHA &&
        pre.adminVerified === true,
      "PREFLIGHT_PREAUTH_REQUIRED",
    );
    const root = process.env.COMPONENT_CANDIDATE_DIR,
      m = await verifyCandidate(root, APP_REVISION);
    assert(m.payloadHash === PAYLOAD, "PREFLIGHT_PAYLOAD_MISMATCH");
    await verifyClosedBootstrapRuntime(root);
    const sources = await candidateSources(root, m),
      auth = new GoogleAuth({
        scopes: [
          "https://www.googleapis.com/auth/cloud-platform",
          "https://www.googleapis.com/auth/firebase.database",
          "https://www.googleapis.com/auth/userinfo.email",
        ],
      });
    const transport = createTransport(sources, () => auth.getClient());
    result.components = await validateComponents(root, m, transport);
    result.status = "PASS";
    result.identity = IDENTITY;
  } catch (e) {
    result.code = safeCode(e);
    process.exitCode = 1;
  }
  await saveJson(path.join(dir, "component-validation.json"), result);
  console.log(
    "COMPONENT_PREFLIGHT_" +
      result.status +
      (result.code ? "_" + result.code : ""),
  );
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    await main();
  } catch (error) {
    console.error("COMPONENT_PREFLIGHT_BLOCKED_" + safeCode(error));
    process.exitCode = 1;
  }
}
