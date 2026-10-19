// Read-only baseline acquisition. No deployment, IAM write, token logging or
// credentials are performed at module load. Gen1 download-URL issuance is the
// existing version-bound read operation; it does not update a Function.
import fs from "node:fs/promises";
import path from "node:path";
import { assert, canonical, sha256, inventory } from "./core.mjs";
import { request as providerRequest } from "./provider.mjs";
import { extractSuccessorArchive } from "./successor-bundle.mjs";
import {
  projectSuccessorFunction,
  normalizeSuccessorFunctionRecord,
} from "./successor-lifecycle.mjs";

const ROOT = "projects/satsuniccode/locations/us-central1";
async function list(port, version) {
  const rows = [],
    seen = new Set();
  let token;
  for (let page = 0; page < 10; page++) {
    const value = await port(
      `https://cloudfunctions.googleapis.com/${version}/${ROOT}/functions?pageSize=100${token ? `&pageToken=${encodeURIComponent(token)}` : ""}`,
    );
    assert(
      value &&
        (!value.unreachable ||
          (Array.isArray(value.unreachable) &&
            value.unreachable.length === 0)) &&
        Array.isArray(value.functions ?? []),
      "SUCCESSOR_BASELINE_INCOMPLETE",
    );
    rows.push(...structuredClone(value.functions ?? []));
    token = value.nextPageToken;
    if (!token) break;
    assert(
      typeof token === "string" && token.length <= 4096 && !seen.has(token),
      "SUCCESSOR_BASELINE_PAGINATION_INVALID",
    );
    seen.add(token);
    assert(page < 9, "SUCCESSOR_BASELINE_PAGINATION_LIMIT");
  }
  return rows;
}
async function listBoth(port) {
  const v2 = await list(port, "v2"),
    v1 = await list(port, "v1");
  const rows = [
    ...v2
      .filter((r) => r.environment === "GEN_2")
      .map((r) => ({
        version: "v2",
        record: normalizeSuccessorFunctionRecord(r),
      })),
    ...v1.map((r) => ({ version: "v1", record: r })),
  ];
  assert(
    v2.every((r) => ["GEN_1", "GEN_2"].includes(r.environment)) &&
      v2
        .filter((r) => r.environment === "GEN_1")
        .every((r) => v1.some((x) => x.name === r.name)) &&
      rows.length > 0 &&
      new Set(rows.map((r) => r.record.name)).size === rows.length,
    "SUCCESSOR_BASELINE_INVENTORY_CONFLICT",
  );
  return rows.sort((a, b) => (a.record.name < b.record.name ? -1 : 1));
}
async function signedSource(url, transport = fetch) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw Error("SUCCESSOR_SOURCE_URL_DENIED");
  }
  assert(
    parsed.protocol === "https:" &&
      parsed.hostname === "storage.googleapis.com" &&
      !parsed.username &&
      !parsed.password &&
      !parsed.port &&
      !parsed.hash,
    "SUCCESSOR_SOURCE_URL_DENIED",
  );
  const response = await transport(parsed.href, {
    method: "GET",
    redirect: "error",
    signal: AbortSignal.timeout(30000),
  });
  assert(response.ok && response.body, "SUCCESSOR_SOURCE_DOWNLOAD_FAILED");
  const reader = response.body.getReader(),
    chunks = [];
  let total = 0;
  try {
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      total += r.value.length;
      assert(total <= 32 * 1024 * 1024, "SUCCESSOR_SOURCE_SIZE_LIMIT");
      chunks.push(r.value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  return Buffer.concat(chunks);
}

export async function acquireSuccessorBaseline(
  directory,
  { request = providerRequest, download = signedSource, clock = Date.now } = {},
) {
  const startedAt = clock(),
    listed = await listBoth(request);
  await fs.mkdir(directory, { mode: 0o700 });
  const archives = new Map(),
    rows = [],
    versions = [],
    iamReads = [];
  for (const { version, record } of listed) {
    assert(
      new RegExp(`^${ROOT}/functions/[A-Za-z][A-Za-z0-9_]{0,62}$`).test(
        record.name,
      ),
      "SUCCESSOR_BASELINE_NAME_INVALID",
    );
    const gen1 = version === "v1",
      source = gen1
        ? { name: record.name, versionId: record.versionId }
        : record.buildConfig?.sourceProvenance?.resolvedStorageSource;
    assert(
      gen1
        ? /^[1-9]\d*$/.test(String(source.versionId ?? ""))
        : source &&
            typeof source.bucket === "string" &&
            typeof source.object === "string" &&
            /^[1-9]\d*$/.test(String(source.generation ?? "")),
      "SUCCESSOR_BASELINE_SOURCE_NOT_PINNED",
    );
    const sourceKey = sha256(canonical(source));
    if (!archives.has(sourceKey)) {
      let bytes;
      if (gen1) {
        const link = await request(
          `https://cloudfunctions.googleapis.com/v1/${record.name}:generateDownloadUrl`,
          { method: "POST", body: { versionId: record.versionId } },
        );
        bytes = await download(link.downloadUrl);
      } else
        bytes = await request(
          `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(source.bucket)}/o/${encodeURIComponent(source.object)}?alt=media&generation=${encodeURIComponent(source.generation)}`,
          { binary: true },
        );
      const archiveHash = sha256(bytes),
        extracted = path.join(directory, sourceKey);
      await extractSuccessorArchive(bytes, archiveHash, extracted);
      // Retained immutable bytes are rollback material, not a new common archive.
      await fs.writeFile(path.join(directory, `${sourceKey}.zip`), bytes, {
        flag: "wx",
        mode: 0o600,
      });
      archives.set(sourceKey, {
        archiveHash,
        members: await inventory(extracted),
      });
    }
    let iamUrl;
    if (gen1)
      iamUrl = `https://cloudfunctions.googleapis.com/v1/${record.name}:getIamPolicy?options.requestedPolicyVersion=3`;
    else {
      const service = record.serviceConfig?.service;
      assert(
        /^projects\/(satsuniccode|295420145391)\/locations\/us-central1\/services\/[a-z][a-z0-9-]{0,62}$/.test(
          service ?? "",
        ),
        "SUCCESSOR_BASELINE_SERVICE_INVALID",
      );
      iamUrl = `https://run.googleapis.com/v2/${service}:getIamPolicy?options.requestedPolicyVersion=3`;
    }
    const iam = await request(iamUrl),
      archive = archives.get(sourceKey);
    iamReads.push({ url: iamUrl, hash: sha256(canonical(iam)) });
    rows.push(projectSuccessorFunction(record, archive.members, iam));
    versions.push({
      id: record.name.split("/").at(-1),
      platform: gen1 ? "gcfv1" : "gcfv2",
      version: gen1 ? String(record.versionId) : record.serviceConfig.revision,
      sourceKey,
      source: structuredClone(source),
      archiveHash: archive.archiveHash,
      iamHash: sha256(canonical(iam)),
    });
  }
  // Reject a source/config/version inventory that changed while downloading.
  assert(
    canonical(await listBoth(request)) === canonical(listed),
    "SUCCESSOR_BASELINE_CHANGED_DURING_READ",
  );
  for (const expected of iamReads)
    assert(
      sha256(canonical(await request(expected.url))) === expected.hash,
      "SUCCESSOR_BASELINE_IAM_CHANGED_DURING_READ",
    );
  const capturedAt = clock();
  assert(
    Number.isSafeInteger(startedAt) &&
      capturedAt >= startedAt &&
      capturedAt - startedAt <= 300000,
    "SUCCESSOR_BASELINE_CAPTURE_TOO_OLD",
  );
  return {
    schemaVersion: 1,
    status: "BASELINE_CAPTURED_NOT_RELEASE_AUTHORITY",
    project: "satsuniccode",
    startedAt,
    capturedAt,
    functions: rows,
    versions,
    functionsDigest: sha256(canonical(rows)),
  };
}
