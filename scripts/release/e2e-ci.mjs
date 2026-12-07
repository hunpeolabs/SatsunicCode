// CI-only outer provenance for the owned demo E2E harness.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawnSync } from "node:child_process";
import { verifyDiscoveryArtifact } from "../discovery-build.mjs";
const require = createRequire(import.meta.url);
const harness = require("../../tests/release/e2e/evidence.cjs");
const inventory = require("../../tests/release/e2e/inventory.cjs");
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
export const sha = (bytes) =>
  crypto.createHash("sha256").update(bytes).digest("hex");
export function canonical(value) {
  if (Array.isArray(value)) return "[" + value.map(canonical).join(",") + "]";
  if (value && typeof value === "object")
    return (
      "{" +
      Object.keys(value)
        .sort()
        .map((k) => JSON.stringify(k) + ":" + canonical(value[k]))
        .join(",") +
      "}"
    );
  return JSON.stringify(value);
}
export function context(env = process.env) {
  const c = {
    repository: env.GITHUB_REPOSITORY,
    sha: env.GITHUB_SHA,
    headSha: env.E2E_WORKFLOW_HEAD_SHA ?? env.GITHUB_SHA,
    runId: env.GITHUB_RUN_ID,
    runAttempt: env.GITHUB_RUN_ATTEMPT,
    workflow: ".github/workflows/release.yml",
  };
  if (
    c.repository !== "hunpeolabs/SatsunicCode" ||
    !/^[a-f0-9]{40}$/.test(c.sha ?? "") ||
    !/^[a-f0-9]{40}$/.test(c.headSha ?? "") ||
    (env.GITHUB_EVENT_NAME === "pull_request" && !env.E2E_WORKFLOW_HEAD_SHA) ||
    !/^[1-9][0-9]*$/.test(c.runId ?? "") ||
    !/^[1-9][0-9]*$/.test(c.runAttempt ?? "")
  )
    throw Error("CURRENT_WORKFLOW_CONTEXT_REQUIRED");
  return c;
}
export function pairs() {
  const v = inventory.validateInventory();
  const result = Object.entries(v.lanes).flatMap(([lane, value]) =>
    value.browsers.map((browser) => ({ lane, browser })),
  );
  const expected = {
    general: ["chromium"],
    "general-learning": ["chromium"],
    "general-account": ["chromium"],
    "general-builder": ["chromium"],
    "general-workspace": ["chromium"],
    "general-studio": ["chromium"],
    "general-studio-identity": ["chromium"],
    visualizer: ["chromium", "firefox", "webkit"],
    editor: ["chromium", "firefox", "webkit"],
    "execution-panel": ["chromium", "firefox", "webkit"],
    "published-sdk": ["chromium", "firefox", "webkit"],
    "real-app": ["chromium", "firefox", "webkit"],
    "editorial-render": ["chromium", "firefox", "webkit"],
    "studio-publishing": ["chromium", "firefox", "webkit"],
    "projects-data": ["chromium", "firefox", "webkit"],
    "authored-workspace": ["chromium", "firefox", "webkit"],
    "rights-render": ["chromium", "firefox", "webkit"],
    "native-observers": ["chromium"],
    "ai-native": ["firefox"],
  };
  if (
    canonical(
      Object.fromEntries(
        Object.entries(v.lanes).map(([k, x]) => [k, x.browsers]),
      ),
    ) !== canonical(expected)
  )
    throw Error("REQUIRED_ENGINE_SET_CHANGED");
  if (
    result.length !== 39 ||
    new Set(result.map((x) => `${x.lane}/${x.browser}`)).size !== 39
  )
    throw Error("EXACT_39_PAIR_INVENTORY_REQUIRED");
  return result;
}
export function outputSeal(base = root) {
  const result = {};
  function walk(relative) {
    const stat = fs.lstatSync(path.join(base, relative));
    if (stat.isSymbolicLink()) throw Error("BUILD_SYMLINK_DENIED");
    if (stat.isDirectory())
      for (const item of fs.readdirSync(path.join(base, relative)).sort())
        walk(relative + "/" + item);
    else if (stat.isFile())
      result[relative] = sha(fs.readFileSync(path.join(base, relative)));
    else throw Error("BUILD_SPECIAL_FILE_DENIED");
  }
  for (const dir of ["apps/web/dist", "functions/lib"]) walk(dir);
  for (const required of [
    "apps/web/dist/discovery-shell.json",
    "functions/lib/functions/src/index.js",
  ])
    if (!result[required]) throw Error("BUILD_ENTRY_MISSING");
  if (result["apps/web/dist/index.html"])
    throw Error("DISCOVERY_STATIC_BYPASS");
  return result;
}
function inputs() {
  return {
    harness: harness.sealDigest(harness.inputSeal()),
    workflow: sha(
      fs.readFileSync(path.join(root, ".github/workflows/release.yml")),
    ),
    ciHelper: sha(fs.readFileSync(fileURLToPath(import.meta.url))),
    discoveryValidator: sha(
      fs.readFileSync(path.join(root, "scripts/discovery-build.mjs")),
    ),
  };
}
const manifestPath = path.join(root, ".e2e-ci-build.json");
function writeExclusive(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + "\n", { flag: "wx" });
}
export function buildManifest(
  c = context(),
  seal = outputSeal(),
  source = inputs(),
  versions = { node: process.version, npm: process.env.E2E_NPM_VERSION },
) {
  if (versions.node !== "v22.22.2" || versions.npm !== "11.12.1")
    throw Error("PINNED_BUILD_TOOLCHAIN_REQUIRED");
  return {
    format: "feedcode-e2e-ci-build-v1",
    context: c,
    inputs: source,
    outputs: seal,
    toolchain: versions,
    commands: [
      "npm run build -w functions",
      "node scripts/feedcode-vercel-runtime-seal.cjs functions/lib",
      "npm run build -w apps/web",
    ],
    environment: "DEMO_EMULATOR_ONLY",
  };
}
export function packet(
  manifest,
  c,
  artifactId,
  artifactDigest,
  currentOutputs,
  currentInputs,
) {
  if (
    manifest.format !== "feedcode-e2e-ci-build-v1" ||
    canonical(manifest.context) !== canonical(c) ||
    manifest.environment !== "DEMO_EMULATOR_ONLY" ||
    canonical(manifest.outputs) !== canonical(currentOutputs) ||
    canonical(manifest.inputs) !== canonical(currentInputs) ||
    manifest.toolchain?.node !== "v22.22.2" ||
    manifest.toolchain?.npm !== "11.12.1"
  )
    throw Error("BUILD_PROVENANCE_MISMATCH");
  if (
    !/^[1-9][0-9]*$/.test(artifactId ?? "") ||
    !/^[a-f0-9]{64}$/.test((artifactDigest ?? "").replace(/^sha256:/, ""))
  )
    throw Error("EXACT_BUILD_ARTIFACT_REQUIRED");
  return {
    format: "feedcode-e2e-ci-provenance-v1",
    context: c,
    artifactId,
    artifactDigest: artifactDigest.replace(/^sha256:/, ""),
    manifestSha256: sha(canonical(manifest)),
    outputDigest: sha(canonical(currentOutputs)),
    inputDigest: sha(canonical(currentInputs)),
  };
}
async function currentPacket() {
  await verifyDiscoveryArtifact(path.join(root, "apps/web/dist"));
  const manifest = JSON.parse(fs.readFileSync(manifestPath));
  if (sha(canonical(manifest)) !== process.env.E2E_BUILD_MANIFEST_SHA256)
    throw Error("TRUSTED_MANIFEST_HASH_MISMATCH");
  return packet(
    manifest,
    context(),
    process.env.E2E_BUILD_ARTIFACT_ID,
    process.env.E2E_BUILD_ARTIFACT_DIGEST,
    outputSeal(),
    inputs(),
  );
}
export const runKey = (p) => sha(canonical(p));
export const artifactName = (c, lane, browser) =>
  `e2e-${c.sha}-${c.runId}-${c.runAttempt}-${lane}-${browser}`;
export function validateArtifactIndex(rows, c, expectedPairs = pairs()) {
  const names = expectedPairs
    .map((x) => artifactName(c, x.lane, x.browser))
    .sort();
  const prefix = `e2e-${c.sha}-${c.runId}-${c.runAttempt}-`;
  const found = rows.filter((x) => x.name?.startsWith(prefix));
  if (
    canonical(found.map((x) => x.name).sort()) !== canonical(names) ||
    new Set(found.map((x) => x.id)).size !== names.length ||
    found.some(
      (x) =>
        !Number.isSafeInteger(x.id) ||
        x.id <= 0 ||
        x.expired ||
        !/^sha256:[a-f0-9]{64}$/.test(x.digest ?? "") ||
        String(x.workflow_run?.id) !== c.runId ||
        x.workflow_run?.head_sha !== c.headSha,
    )
  )
    throw Error("INCOMPLETE_CURRENT_RUN_ARTIFACTS");
  return found.map((x) => ({ id: x.id, name: x.name, digest: x.digest }));
}
export async function boundedResponse(response) {
  const reader = response.body.getReader(),
    chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 2097152) {
        await reader.cancel();
        throw Error("ARTIFACT_RESPONSE_TOO_LARGE");
      }
      chunks.push(Buffer.from(value));
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks).toString("utf8");
}
async function indexArtifacts(directory) {
  const c = context();
  if (!process.env.GITHUB_TOKEN) throw Error("ACTIONS_READ_TOKEN_REQUIRED");
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const url = `https://api.github.com/repos/${c.repository}/actions/runs/${c.runId}/artifacts?per_page=100&page=${page}`;
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: {
        Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
    });
    if (!response.ok) throw Error("ARTIFACT_METADATA_UNAVAILABLE");
    const raw = await boundedResponse(response);
    const value = JSON.parse(raw);
    if (!Array.isArray(value.artifacts))
      throw Error("ARTIFACT_RESPONSE_INVALID");
    all.push(...value.artifacts);
    if (value.artifacts.length < 100) break;
    if (page === 10) throw Error("ARTIFACT_LIST_BOUND_EXCEEDED");
  }
  const build = all.filter(
    (x) => String(x.id) === process.env.E2E_BUILD_ARTIFACT_ID,
  );
  if (
    build.length !== 1 ||
    build[0].expired ||
    build[0].digest !==
      "sha256:" +
        process.env.E2E_BUILD_ARTIFACT_DIGEST?.replace(/^sha256:/, "") ||
    String(build[0].workflow_run?.id) !== c.runId ||
    build[0].workflow_run?.head_sha !== c.headSha
  )
    throw Error("BUILD_ARTIFACT_METADATA_MISMATCH");
  const index = validateArtifactIndex(all, c);
  fs.mkdirSync(directory, { recursive: true });
  writeExclusive(path.join(directory, "artifact-index.json"), {
    context: c,
    artifacts: index,
  });
  fs.appendFileSync(
    process.env.GITHUB_OUTPUT,
    `artifact-ids=${index.map((x) => x.id).join(",")}\n`,
  );
}
export function verifyPairPackets(
  directory,
  expectedPacket,
  expectedPairs = pairs(),
) {
  const expected = expectedPairs
    .map((x) => `${x.lane}-${x.browser}-provenance.json`)
    .sort();
  const actual = fs
    .readdirSync(directory)
    .filter((x) => x.endsWith("-provenance.json"))
    .sort();
  if (canonical(actual) !== canonical(expected))
    throw Error("EXACT_PAIR_PROVENANCE_SET_REQUIRED");
  for (const name of expected)
    if (
      canonical(JSON.parse(fs.readFileSync(path.join(directory, name)))) !==
      canonical(expectedPacket)
    )
      throw Error("STALE_OR_WRONG_PAIR_PROVENANCE");
}
export function failureCode(error) {
  const codes = new Set([
    "CURRENT_WORKFLOW_CONTEXT_REQUIRED",
    "BUILD_ENTRY_MISSING",
    "DISCOVERY_STATIC_BYPASS",
    "DISCOVERY_SHELL_INVALID",
    "DISCOVERY_ASSETS_MISSING",
    "DISCOVERY_ROBOTS_DRIFT",
    "TRUSTED_MANIFEST_HASH_MISMATCH",
    "BUILD_PROVENANCE_MISMATCH",
    "PINNED_BUILD_TOOLCHAIN_REQUIRED",
    "REQUIRED_LANE_FAILED",
    "MATRIX_NOT_SUCCESSFUL",
    "BUILD_CHANGED_DURING_LANE",
  ]);
  return codes.has(error?.message)
    ? error.message
    : "E2E_CI_PROVENANCE_OR_EXECUTION_FAILED";
}
export function writeFailure(directory, lane, browser, error, c = context()) {
  inventory.getLane(lane, browser);
  fs.mkdirSync(directory, { recursive: true });
  writeExclusive(path.join(directory, `${lane}-${browser}-failure.json`), {
    format: "feedcode-e2e-ci-failure-v1",
    status: "FAILED_NOT_ACCEPTANCE",
    context: c,
    lane,
    browser,
    code: failureCode(error),
    qualification: "NOT_VERIFIED",
  });
}
export function beginAttempt(directory, lane, browser, c = context()) {
  inventory.getLane(lane, browser);
  fs.mkdirSync(directory, { recursive: true });
  writeExclusive(path.join(directory, `${lane}-${browser}-attempt.json`), {
    format: "feedcode-e2e-ci-attempt-v1",
    context: c,
    lane,
    browser,
    status: "ATTEMPT_STARTED_NOT_ACCEPTANCE",
    qualification: "NOT_VERIFIED",
  });
}
async function main() {
  const [mode, directory, lane, browser] = process.argv.slice(2);
  if (mode === "seal-build") {
    await verifyDiscoveryArtifact(path.join(root, "apps/web/dist"));
    const manifest = buildManifest();
    writeExclusive(manifestPath, manifest);
    fs.appendFileSync(
      process.env.GITHUB_OUTPUT,
      `manifest-sha256=${sha(canonical(manifest))}\n`,
    );
    return;
  }
  if (mode === "matrix") {
    console.log(JSON.stringify({ include: pairs() }));
    return;
  }
  if (mode === "index") {
    await indexArtifacts(directory);
    return;
  }
  if (!directory) throw Error("REPORT_DIRECTORY_REQUIRED");
  if (mode === "begin") {
    beginAttempt(directory, lane, browser);
    return;
  }
  const p = await currentPacket(),
    key = runKey(p);
  if (mode === "run") {
    inventory.getLane(lane, browser);
    fs.mkdirSync(directory, { recursive: true });
    writeExclusive(
      path.join(directory, `${lane}-${browser}-provenance.json`),
      p,
    );
    const child = spawnSync(
      process.execPath,
      [
        "tests/release/e2e/run-lane.cjs",
        lane,
        "--browser",
        browser,
        "--run-id",
        key,
        "--report-dir",
        directory,
      ],
      { cwd: root, stdio: "inherit", timeout: 2100000 },
    );
    if (canonical(await currentPacket()) !== canonical(p))
      throw Error("BUILD_CHANGED_DURING_LANE");
    if (child.error || child.status !== 0) throw Error("REQUIRED_LANE_FAILED");
    return;
  }
  if (mode === "aggregate") {
    if (process.env.E2E_MATRIX_RESULT !== "success")
      throw Error("MATRIX_NOT_SUCCESSFUL");
    const index = JSON.parse(
      fs.readFileSync(
        path.join(directory, "..", "metadata", "artifact-index.json"),
      ),
    );
    if (canonical(index.context) !== canonical(context()))
      throw Error("STALE_ARTIFACT_INDEX");
    // Already validated against current-run API metadata by index command.
    const names = pairs()
      .map((x) => artifactName(context(), x.lane, x.browser))
      .sort();
    if (
      canonical(index.artifacts.map((x) => x.name).sort()) !== canonical(names)
    )
      throw Error("ARTIFACT_INDEX_PAIR_MISMATCH");
    verifyPairPackets(directory, p);
    const result = harness.aggregate(directory, key);
    if (result.lanes !== pairs().length) throw Error("INCOMPLETE_AGGREGATE");
    writeExclusive(path.join(directory, "ci-provenance.json"), p);
    writeExclusive(path.join(directory, "ci-aggregate.json"), {
      ...result,
      provenanceSha256: key,
      source: "CURRENT_GITHUB_RUN_DEMO_E2E_NOT_PRODUCTION",
    });
    console.log(JSON.stringify(result));
    return;
  }
  throw Error("UNKNOWN_CI_MODE");
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
)
  main().catch((error) => {
    const [mode, directory, lane, browser] = process.argv.slice(2);
    if (["begin", "run"].includes(mode)) {
      try {
        writeFailure(directory, lane, browser, error);
      } catch {
        /* Preserve prior evidence; no raw errors. */
      }
    }
    console.error(
      JSON.stringify({ stage: "E2E_CI", code: failureCode(error) }),
    );
    process.exitCode = 1;
  });
