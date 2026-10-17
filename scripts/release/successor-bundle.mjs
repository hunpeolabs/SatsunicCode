import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { execFile } from "node:child_process";
import { createRequire } from "node:module";
import { productionOptions, validateSource } from "../production-config.mjs";
import { verifyDiscoveryArtifact } from "../discovery-build.mjs";
import {
  assert,
  canonical,
  sha256,
  verifyCandidate,
  inventory,
} from "./core.mjs";
import {
  buildManifest,
  packet,
  pairs,
  runKey,
  outputSeal,
  validateArtifactIndex,
  verifyPairPackets,
} from "./e2e-ci.mjs";
import {
  validateSuccessorReference,
  validateSuccessorProducer,
  validateSuccessorArtifacts,
  verifySuccessorArchive,
} from "./successor-contract.mjs";
const run = promisify(execFile);
const root = fileURLToPath(new URL("../../", import.meta.url));
const harness = createRequire(import.meta.url)(
  "../../tests/release/e2e/evidence.cjs",
);
const REPO = "phamhungptithcm/SatsunicCode";
const BASE = `https://api.github.com/repos/${REPO}`;
const MAX_ZIP = 512 * 1024 * 1024;
const MAX_JSON = 2 * 1024 * 1024;
const readJson = async (f) => JSON.parse(await fs.readFile(f, "utf8"));

async function bounded(response, limit) {
  assert(
    response.body &&
      (!response.headers.has("content-length") ||
        Number(response.headers.get("content-length")) <= limit),
    "SUCCESSOR_RESPONSE_TOO_LARGE",
  );
  const reader = response.body.getReader(),
    chunks = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      assert(size <= limit, "SUCCESSOR_RESPONSE_TOO_LARGE");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}

// A GET-only adapter. Authorization is sent solely to the fixed GitHub API.
// Redirect URLs are never logged and never receive the GitHub token.
export function githubSuccessorReader(token, transport = fetch) {
  assert(
    typeof token === "string" && token.length > 0 && !/[\r\n]/.test(token),
    "SUCCESSOR_ACTIONS_TOKEN_REQUIRED",
  );
  async function request(url, authenticated) {
    try {
      return await transport(url, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(30000),
        headers: authenticated
          ? {
              Authorization: `Bearer ${token}`,
              Accept: "application/vnd.github+json",
              "X-GitHub-Api-Version": "2022-11-28",
            }
          : {},
      });
    } catch {
      throw Error("SUCCESSOR_GITHUB_READ_FAILED");
    }
  }
  return {
    async json(endpoint) {
      assert(
        /^(?:\/collaborators\/[A-Za-z0-9-]{1,39}\/permission|\/git\/ref\/heads\/main)$/.test(
          endpoint,
        ) ||
          /^\/actions\/(runs\/[1-9]\d*(?:\/attempts\/[1-9]\d*(?:\/jobs)?|\/artifacts)?|artifacts\/[1-9]\d*)(?:\?per_page=100&page=[1-9]\d*)?$/.test(
            endpoint,
          ),
        "SUCCESSOR_GITHUB_ROUTE_DENIED",
      );
      const response = await request(BASE + endpoint, true);
      assert(response.status === 200, "SUCCESSOR_GITHUB_METADATA_UNAVAILABLE");
      try {
        return JSON.parse((await bounded(response, MAX_JSON)).toString("utf8"));
      } catch {
        throw Error("SUCCESSOR_GITHUB_METADATA_INVALID");
      }
    },
    async archive(id, maxBytes = MAX_ZIP) {
      assert(
        Number.isSafeInteger(maxBytes) && maxBytes > 0 && maxBytes <= MAX_ZIP,
        "SUCCESSOR_ARCHIVE_SIZE_LIMIT_INVALID",
      );
      assert(
        Number.isSafeInteger(id) && id > 0,
        "SUCCESSOR_ARTIFACT_ID_INVALID",
      );
      const redirect = await request(
        `${BASE}/actions/artifacts/${id}/zip`,
        true,
      );
      assert(redirect.status === 302, "SUCCESSOR_ARCHIVE_REDIRECT_REQUIRED");
      let location;
      try {
        location = new URL(redirect.headers.get("location"));
      } catch {
        throw Error("SUCCESSOR_ARCHIVE_HOST_DENIED");
      }
      assert(
        location.protocol === "https:" &&
          !location.username &&
          !location.password &&
          !location.port &&
          !location.hash &&
          (/^[a-z0-9-]+\.blob\.core\.windows\.net$/.test(location.hostname) ||
            /^[a-z0-9-]+\.actions\.githubusercontent\.com$/.test(
              location.hostname,
            )),
        "SUCCESSOR_ARCHIVE_HOST_DENIED",
      );
      const response = await request(location.href, false);
      assert(response.status === 200, "SUCCESSOR_ARCHIVE_READ_FAILED");
      return bounded(response, maxBytes);
    },
  };
}

async function pages(reader, endpoint, field) {
  const rows = [];
  for (let page = 1; page <= 10; page++) {
    const result = await reader.json(`${endpoint}?per_page=100&page=${page}`);
    assert(
      Array.isArray(result[field]) &&
        Number.isSafeInteger(result.total_count) &&
        result.total_count >= 0 &&
        result.total_count <= 1000,
      "SUCCESSOR_PAGINATION_INVALID",
    );
    rows.push(...result[field]);
    if (rows.length === result.total_count) return rows;
    assert(
      result[field].length === 100 && rows.length < result.total_count,
      "SUCCESSOR_PAGINATION_INCOMPLETE",
    );
  }
  throw Error("SUCCESSOR_PAGINATION_LIMIT");
}

export async function extractSuccessorArchive(
  bytes,
  digest,
  destination,
  profile,
) {
  assert(
    profile === undefined || profile === "checkpoint",
    "SUCCESSOR_ZIP_PROFILE_INVALID",
  );
  verifySuccessorArchive(bytes, digest);
  const zip = `${destination}.zip`;
  await fs.writeFile(zip, bytes, { flag: "wx", mode: 0o600 });
  try {
    await run(
      "python3",
      [
        fileURLToPath(new URL("successor-extract.py", import.meta.url)),
        zip,
        destination,
        ...(profile ? [profile] : []),
      ],
      { timeout: 60000, maxBuffer: 4096 },
    );
  } catch {
    throw Error("SUCCESSOR_EXTRACTION_REJECTED");
  } finally {
    await fs.unlink(zip);
  }
  return destination;
}

export async function retrieveSuccessorBundles(
  reference,
  destination,
  reader,
  clock = Date.now,
) {
  const now = clock();
  validateSuccessorReference(reference);
  const producer = await reader.json(`/actions/runs/${reference.runId}`);
  const jobs = await pages(
    reader,
    `/actions/runs/${reference.runId}/attempts/${reference.runAttempt}/jobs`,
    "jobs",
  );
  const { context } = validateSuccessorProducer(reference, producer, jobs, now);
  const all = await pages(
    reader,
    `/actions/runs/${reference.runId}/artifacts`,
    "artifacts",
  );
  const selected = all.filter((a) =>
    [reference.candidate.id, reference.aggregate.id].includes(a.id),
  );
  const selectedMetadata = validateSuccessorArtifacts(
    reference,
    producer,
    selected,
    now,
  );
  await fs.mkdir(destination, { mode: 0o700 });
  for (const kind of ["aggregate", "candidate"]) {
    const archive = await reader.archive(reference[kind].id);
    await extractSuccessorArchive(
      archive,
      reference[kind].digest,
      path.join(destination, kind),
    );
  }
  const provenance = await readJson(
    path.join(destination, "aggregate/reports/ci-provenance.json"),
  );
  const build = all.filter((a) => String(a.id) === provenance.artifactId);
  assert(
    build.length === 1 &&
      build[0].name ===
        `e2e-build-${reference.revision}-${reference.runId}-${reference.runAttempt}` &&
      build[0].digest === `sha256:${provenance.artifactDigest}` &&
      build[0].expired === false &&
      Date.parse(build[0].expires_at) > now &&
      build[0].workflow_run?.id === reference.runId &&
      build[0].workflow_run.head_sha === reference.revision &&
      build[0].workflow_run.repository_id === 1403508327 &&
      build[0].workflow_run.head_repository_id === 1403508327 &&
      build[0].workflow_run.head_branch === "main" &&
      Date.parse(build[0].created_at) >= Date.parse(producer.run_started_at) &&
      Date.parse(build[0].created_at) <= Date.parse(producer.updated_at),
    "SUCCESSOR_BUILD_ARTIFACT_MISMATCH",
  );
  await extractSuccessorArchive(
    await reader.archive(build[0].id),
    provenance.artifactDigest,
    path.join(destination, "build"),
  );
  const latest = await reader.json(`/actions/runs/${reference.runId}`);
  validateSuccessorProducer(reference, latest, jobs, clock());
  validateSuccessorArtifacts(reference, latest, selected, clock());
  assert(
    Date.parse(build[0].expires_at) > clock(),
    "SUCCESSOR_BUILD_ARTIFACT_EXPIRED",
  );
  return {
    context,
    selectedMetadata,
    artifacts: all,
    build: { id: build[0].id, digest: provenance.artifactDigest },
  };
}

// The exact producer checkout is required: the existing harness intentionally
// reads its own repo source and actual demo build. Materialize only fresh build
// destinations; never overlay existing output or alter a source file.
export async function verifySuccessorBundles(reference, directory, metadata) {
  validateSuccessorReference(reference);
  const { stdout } = await run("git", ["rev-parse", "HEAD"], { cwd: root });
  assert(
    stdout.trim() === reference.revision,
    "SUCCESSOR_SOURCE_CHECKOUT_MISMATCH",
  );
  const dirty = await run("git", ["diff", "--name-only", "HEAD"], {
    cwd: root,
  });
  assert(!dirty.stdout.trim(), "SUCCESSOR_DIRTY_SOURCE_CHECKOUT");
  const buildRoot = path.join(directory, "build");
  const buildFiles = await inventory(buildRoot);
  assert(
    buildFiles.every(
      (f) =>
        f.path === ".e2e-ci-build.json" ||
        /^(apps\/web\/dist|functions\/lib)\//.test(f.path),
    ),
    "SUCCESSOR_BUILD_PATH_DENIED",
  );
  const created = [];
  try {
    for (const relative of ["apps/web/dist", "functions/lib"]) {
      const target = path.join(root, relative);
      await fs.mkdir(target);
      created.push(target);
      for (const name of await fs.readdir(path.join(buildRoot, relative)))
        await fs.cp(
          path.join(buildRoot, relative, name),
          path.join(target, name),
          {
            recursive: true,
            errorOnExist: true,
            force: false,
          },
        );
    }
    const manifest = await readJson(path.join(buildRoot, ".e2e-ci-build.json"));
    await verifyDiscoveryArtifact(path.join(root, "apps/web/dist"));
    const local = buildManifest(metadata.context, outputSeal(root), undefined, {
      node: process.version,
      npm: "11.12.1",
    });
    const proof = packet(
      manifest,
      metadata.context,
      String(metadata.build.id),
      metadata.build.digest,
      local.outputs,
      local.inputs,
    );
    const reports = path.join(directory, "aggregate/reports");
    assert(
      canonical(await readJson(path.join(reports, "ci-provenance.json"))) ===
        canonical(proof),
      "SUCCESSOR_AGGREGATE_PROVENANCE_MISMATCH",
    );
    // The producer adds ci-provenance.json after calling verifyPairPackets.
    // Revalidate the exact published set, then reuse that pre-aggregate helper
    // with only the pair packets in an owned temporary directory.
    const packetNames = pairs().map(
      ({ lane, browser }) => `${lane}-${browser}-provenance.json`,
    );
    assert(
      canonical(
        (await fs.readdir(reports))
          .filter((n) => n.endsWith("-provenance.json"))
          .sort(),
      ) === canonical([...packetNames, "ci-provenance.json"].sort()),
      "SUCCESSOR_EXACT_PUBLISHED_PROVENANCE_REQUIRED",
    );
    const packets = await fs.mkdtemp(path.join(directory, ".pair-provenance-"));
    try {
      for (const name of packetNames)
        await fs.copyFile(path.join(reports, name), path.join(packets, name));
      verifyPairPackets(packets, proof);
    } finally {
      await fs.rm(packets, { recursive: true, force: true });
    }
    const index = await readJson(
      path.join(directory, "aggregate/metadata/artifact-index.json"),
    );
    const resolved = validateArtifactIndex(
      metadata.artifacts,
      metadata.context,
    );
    const byId = (rows) => [...rows].sort((a, b) => a.id - b.id);
    assert(
      canonical(index.context) === canonical(metadata.context) &&
        canonical(byId(index.artifacts)) === canonical(byId(resolved)),
      "SUCCESSOR_PAIR_METADATA_MISMATCH",
    );
    const actual = harness.aggregate(reports, runKey(proof));
    assert(actual.lanes === pairs().length, "SUCCESSOR_INCOMPLETE_MATRIX");
    const expected = {
      ...actual,
      provenanceSha256: runKey(proof),
      source: "CURRENT_GITHUB_RUN_DEMO_E2E_NOT_PRODUCTION",
    };
    assert(
      canonical(await readJson(path.join(reports, "ci-aggregate.json"))) ===
        canonical(expected),
      "SUCCESSOR_AGGREGATE_RECEIPTS_MISMATCH",
    );
    const candidate = await verifyCandidate(
      path.join(directory, "candidate"),
      reference.revision,
    );
    await verifyDiscoveryArtifact(
      path.join(directory, "candidate/hosting"),
      path.join(directory, "candidate/functions"),
    );
    assert(
      candidate.payloadHash === reference.payloadHash,
      "SUCCESSOR_PAYLOAD_MISMATCH",
    );
    const policy = await readJson(
      path.join(root, "config/release-policy.json"),
    );
    const sourceContract = await validateSource(
      root,
      {},
      await productionOptions(root),
    );
    const contract = await readJson(
      path.join(directory, "candidate/runtime/production-contract.json"),
    );
    assert(
      candidate.releasePolicyHash === sha256(canonical(policy)) &&
        candidate.productionConfigHash === policy.configDigest &&
        contract.configSha256 === candidate.productionConfigHash &&
        contract.sourceContractSha256 === candidate.productionSourceHash &&
        sha256(canonical(contract.sourceContract)) ===
          candidate.productionSourceHash &&
        canonical(sourceContract) === canonical(contract.sourceContract) &&
        canonical(
          await readJson(
            path.join(directory, "candidate/runtime/release-policy.json"),
          ),
        ) === canonical(policy),
      "SUCCESSOR_PRODUCTION_CONTRACT_MISMATCH",
    );
    return {
      schemaVersion: 1,
      status: "PRODUCER_BUNDLES_VERIFIED_NOT_DEPLOYMENT_AUTHORITY",
      reference,
      producerContext: metadata.context,
      provenanceHash: runKey(proof),
      matrixPairs: pairs(),
      candidateManifestHash: sha256(canonical(candidate)),
      aggregateHash: sha256(canonical(expected)),
    };
  } finally {
    for (const target of created.reverse())
      await fs.rm(target, { recursive: true, force: true });
  }
}
