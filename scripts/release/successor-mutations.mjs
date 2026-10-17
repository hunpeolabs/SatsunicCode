// Exact-target REST adapter. No CLI, credentials or requests at module load.
// Activation still requires admission, signed intent, a qualified private journal
// store and fresh complete baseline. No broad Firebase deployment or auto retry.
import { GoogleAuth } from "google-auth-library";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { assert, canonical, sha256, inventory } from "./core.mjs";
import { extractSuccessorArchive } from "./successor-bundle.mjs";
import { publicDiscoveryPartition } from "./successor-contract.mjs";
import { successorWorkflowContext } from "./successor-rollout.mjs";
import {
  verifySignedSuccessorIntent,
  successorAssetUnion,
} from "./successor-lifecycle.mjs";
const HOST = "https://firebasehosting.googleapis.com/v1beta1/",
  SITE = "sites/satsuniccode";
const CF = "https://cloudfunctions.googleapis.com/v2/",
  ROOT = "projects/satsuniccode/locations/us-central1",
  FN = `${ROOT}/functions/publicDiscovery`;
const digest = (v) => sha256(canonical(v)),
  same = (a, b) => canonical(a) === canonical(b),
  hash = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const version = (v) =>
  typeof v === "string" && /^sites\/satsuniccode\/versions\/[a-z0-9]+$/.test(v);
const publicPath = (v) =>
  typeof v === "string" &&
  /^\/[A-Za-z0-9_./-]+$/.test(v) &&
  !v
    .slice(1)
    .split("/")
    .some((p) => !p || p.startsWith("."));
const generation = (v) => typeof v === "string" && /^[1-9]\d*$/.test(v);

// Every authenticated call rechecks workflow and the existing deployer identity.
// Signed upload/public URLs never receive credentials. Errors never include URLs,
// headers or provider bodies; transport failure is uncertain, not safe to retry.
export function successorHttp({
  env = process.env,
  clientPort,
  fetchPort = fetch,
} = {}) {
  const auth = new GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });
  return async (
    url,
    {
      method = "GET",
      body,
      authenticated = true,
      binary = false,
      maxBytes = 32 * 1024 * 1024,
      contentType = "application/json",
    } = {},
  ) => {
    successorWorkflowContext(env);
    const u = new URL(url);
    assert(
      u.protocol === "https:" &&
        !u.username &&
        !u.password &&
        !u.hash &&
        !u.port,
      "SUCCESSOR_HTTP_URL_DENIED",
    );
    const allowed = [
      "firebasehosting.googleapis.com",
      "upload-firebasehosting.googleapis.com",
      "cloudfunctions.googleapis.com",
      "storage.googleapis.com",
      "run.googleapis.com",
    ];
    assert(
      authenticated
        ? allowed.includes(u.hostname)
        : ["storage.googleapis.com", "feedcode.me"].includes(u.hostname),
      "SUCCESSOR_HTTP_HOST_DENIED",
    );
    assert(
      ["GET", "POST", "PATCH", "PUT"].includes(method) &&
        Number.isSafeInteger(maxBytes) &&
        maxBytes > 0 &&
        maxBytes <= 32 * 1024 * 1024,
      "SUCCESSOR_HTTP_OPTIONS_INVALID",
    );
    const headers = { "Content-Type": contentType };
    if (authenticated) {
      const client = await (clientPort ? clientPort() : auth.getClient());
      assert(
        client.getServiceAccountEmail?.() ===
          "release-deployer@satsuniccode.iam.gserviceaccount.com",
        "SUCCESSOR_DEPLOYER_IDENTITY_REQUIRED",
      );
      const token = await client.getAccessToken();
      assert(
        typeof token?.token === "string" && token.token.length > 0,
        "SUCCESSOR_CREDENTIALS_REQUIRED",
      );
      headers.Authorization = `Bearer ${token.token}`;
      headers["x-goog-user-project"] = "satsuniccode";
    }
    try {
      const response = await fetchPort(url, {
        method,
        headers,
        body:
          body === undefined
            ? undefined
            : Buffer.isBuffer(body)
              ? body
              : JSON.stringify(body),
        redirect: "error",
        signal: AbortSignal.timeout(30000),
      });
      assert(response.ok && response.body, "SUCCESSOR_HTTP_RESPONSE_FAILED");
      const chunks = [];
      let total = 0;
      const reader = response.body.getReader();
      try {
        while (true) {
          const r = await reader.read();
          if (r.done) break;
          total += r.value.length;
          assert(total <= maxBytes, "SUCCESSOR_HTTP_SIZE_LIMIT");
          chunks.push(r.value);
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      const bytes = Buffer.concat(chunks);
      return binary
        ? bytes
        : bytes.length
          ? JSON.parse(bytes.toString("utf8"))
          : {};
    } catch {
      throw Error("SUCCESSOR_HTTP_OUTCOME_UNKNOWN");
    }
  };
}

export async function readSuccessorHostingFiles(http, name, status) {
  assert(
    version(name) && ["ACTIVE", "EXPECTED"].includes(status),
    "SUCCESSOR_HOSTING_FILE_QUERY_INVALID",
  );
  const files = {},
    seen = new Set();
  let token;
  for (let page = 0; page < 10; page++) {
    const r = await http(
      `${HOST}${name}/files?status=${status}&pageSize=1000${token ? `&pageToken=${encodeURIComponent(token)}` : ""}`,
    );
    assert(Array.isArray(r.files ?? []), "SUCCESSOR_HOSTING_FILES_INVALID");
    for (const f of r.files ?? []) {
      assert(
        f.status === status &&
          publicPath(f.path) &&
          hash(f.hash) &&
          !Object.hasOwn(files, f.path),
        "SUCCESSOR_HOSTING_FILE_INVALID",
      );
      files[f.path] = f.hash;
    }
    token = r.nextPageToken;
    if (!token) break;
    assert(
      typeof token === "string" &&
        token.length <= 4096 &&
        !seen.has(token) &&
        page < 9,
      "SUCCESSOR_HOSTING_PAGINATION_INVALID",
    );
    seen.add(token);
  }
  return files;
}

export async function readSuccessorHosting(http) {
  const release = await http(`${HOST}${SITE}/releases?pageSize=1`),
    name = release.releases?.[0]?.version?.name;
  assert(version(name), "SUCCESSOR_HOSTING_VERSION_REQUIRED");
  const metadata = await http(HOST + name);
  assert(
    metadata.name === name &&
      metadata.status === "FINALIZED" &&
      metadata.config &&
      typeof metadata.config === "object",
    "SUCCESSOR_HOSTING_METADATA_INVALID",
  );
  const files = await readSuccessorHostingFiles(http, name, "ACTIVE");
  const pending = await readSuccessorHostingFiles(http, name, "EXPECTED");
  assert(Object.keys(pending).length === 0, "SUCCESSOR_HOSTING_PENDING_FILES");
  assert(Object.keys(files).length > 0, "SUCCESSOR_HOSTING_EMPTY");
  const latest = await http(`${HOST}${SITE}/releases?pageSize=1`);
  assert(
    latest.releases?.[0]?.version?.name === name,
    "SUCCESSOR_HOSTING_CHANGED_DURING_READ",
  );
  return { name, config: structuredClone(metadata.config), files };
}

// Retain old provider hashes exactly; verify old public bytes separately because
// gzip encoders can differ. Only new immutable candidate files are compressed.
export function composeSuccessorHosting(snapshot, oldBytes, candidateBytes) {
  assert(
    version(snapshot?.name) &&
      snapshot.config &&
      Object.keys(oldBytes).length === Object.keys(snapshot.files).length,
    "SUCCESSOR_HOSTING_INPUT_INVALID",
  );
  const rows = (map) =>
    Object.entries(map).map(([p, b]) => {
      assert(
        publicPath(p) && Buffer.isBuffer(b) && b.length <= 16 * 1024 * 1024,
        "SUCCESSOR_HOSTING_BYTES_INVALID",
      );
      return { path: `hosting${p}`, sha256: sha256(b) };
    });
  assert(
    Object.keys(snapshot.files).every(
      (p) =>
        publicPath(p) && hash(snapshot.files[p]) && Object.hasOwn(oldBytes, p),
    ),
    "SUCCESSOR_HOSTING_OLD_BYTES_MISSING",
  );
  const retention = successorAssetUnion(rows(oldBytes), rows(candidateBytes));
  const files = { ...snapshot.files },
    objects = {},
    raw = {};
  let total = 0;
  for (const row of retention.files) {
    const p = row.path.slice("hosting".length),
      b = oldBytes[p] ?? candidateBytes[p];
    total += b.length;
    assert(total <= 128 * 1024 * 1024, "SUCCESSOR_HOSTING_TOTAL_SIZE_LIMIT");
    raw[p] = Buffer.from(b);
    if (!Object.hasOwn(files, p)) {
      const gzip = gzipSync(b, { level: 9 });
      const h = sha256(gzip);
      files[p] = h;
      objects[h] = gzip;
    }
  }
  return {
    snapshot: structuredClone(snapshot),
    retention,
    files,
    objects,
    raw,
  };
}
export function planSuccessorMutationCheckpoints(
  composition,
  { rollbackRequests = 4, failureReserve = 3, groupUploads = false } = {},
) {
  const paths = Object.keys(composition.files).length;
  assert(
    paths > 0 &&
      paths <= 10000 &&
      Number.isSafeInteger(rollbackRequests) &&
      rollbackRequests >= 2 &&
      Number.isSafeInteger(failureReserve) &&
      failureReserve >= 3 &&
      typeof groupUploads === "boolean",
    "SUCCESSOR_CHECKPOINT_PLAN_INVALID",
  );
  const uploads = new Set(Object.values(composition.files)).size;
  const populate = Math.ceil(paths / 1000),
    forwardRequests = uploads + populate + 6;
  const checkpoints = groupUploads
    ? (populate + 6 + rollbackRequests) * 3 + 2 + failureReserve
    : (forwardRequests + rollbackRequests) * 3 + failureReserve;
  // Both group records repeat their complete manifest. Reserve generous fixed
  // overhead for 32 transport records, 64 logical records and the signed intent;
  // ZIP uses storage mode in the workflow, below its separate 2 MiB cap.
  const groupBytes = Buffer.byteLength(
    canonical({
      files: Object.entries(composition.files).map(([path, hash]) => ({
        path,
        hash,
      })),
      uploads: [...new Set(Object.values(composition.files))].map((sha256) => ({
        sha256,
        size: 16 * 1024 * 1024,
      })),
    }),
  );
  const maximumCheckpointBytes = 2 * groupBytes + 32 * 4096 + 64 * 1024 + 32768;
  return {
    maximumCheckpointBytes,
    paths,
    maximumUploads: uploads,
    uploadMode: groupUploads ? "STAGING_GROUP" : "PER_REQUEST",
    populateRequests: populate,
    forwardRequests,
    rollbackRequests,
    failureReserve,
    checkpoints,
    limit: 32,
    status:
      checkpoints > 32
        ? "BLOCKED_CHECKPOINT_CAP"
        : maximumCheckpointBytes > 1536 * 1024
          ? "BLOCKED_CHECKPOINT_BYTES"
          : "WITHIN_CAP",
  };
}

export async function verifySuccessorPublicAssets(composition, http) {
  for (const [p, bytes] of Object.entries(composition.raw)) {
    const actual = await http(`https://feedcode.me${p}`, {
      authenticated: false,
      binary: true,
      maxBytes: 16 * 1024 * 1024,
    });
    assert(
      Buffer.isBuffer(actual) && sha256(actual) === sha256(bytes),
      "SUCCESSOR_PUBLIC_ASSET_DRIFT",
    );
  }
}

export async function verifySuccessorSourceArchive(zip, sourceHash) {
  const temp = await fs.mkdtemp(
    path.join(os.tmpdir(), "successor-source-check-"),
  );
  try {
    const dir = path.join(temp, "source");
    await extractSuccessorArchive(zip, sha256(zip), dir);
    const members = await inventory(dir);
    assert(
      digest(members.sort((a, b) => (a.path < b.path ? -1 : 1))) === sourceHash,
      "SUCCESSOR_FUNCTION_ARCHIVE_MEMBERS_DRIFT",
    );
  } finally {
    await fs.rm(temp, { recursive: true, force: true });
  }
}

// Reuse only an existing exact Gen2 generation for the two-request rollback
// graph. Missing/deleted source blocks forward admission; no upload fallback.
export async function verifySuccessorRollbackSource(
  reference,
  expectedSourceHash,
  http,
) {
  assert(
    reference &&
      same(Object.keys(reference).sort(), [
        "archiveHash",
        "source",
        "sourceHash",
      ]) &&
      reference.sourceHash === expectedSourceHash &&
      hash(reference.archiveHash),
    "SUCCESSOR_ROLLBACK_REFERENCE_INVALID",
  );
  const source = reference.source;
  assert(
    source &&
      same(Object.keys(source).sort(), ["bucket", "generation", "object"]) &&
      typeof source.bucket === "string" &&
      /^[a-z0-9][a-z0-9._-]{1,220}$/.test(source.bucket) &&
      typeof source.object === "string" &&
      source.object.length > 0 &&
      source.object.length <= 1024 &&
      generation(String(source.generation)),
    "SUCCESSOR_ROLLBACK_SOURCE_NOT_PINNED",
  );
  const url = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(source.bucket)}/o/${encodeURIComponent(source.object)}?alt=media&generation=${encodeURIComponent(source.generation)}`;
  const zip = await http(url, { binary: true });
  assert(
    Buffer.isBuffer(zip) && sha256(zip) === reference.archiveHash,
    "SUCCESSOR_ROLLBACK_ARCHIVE_DRIFT",
  );
  await verifySuccessorSourceArchive(zip, expectedSourceHash);
  return {
    source: structuredClone(source),
    archiveHash: reference.archiveHash,
    sourceHash: expectedSourceHash,
  };
}

// Prepare the exact two rollback requests only after both retained targets are
// read back. Dispatch still requires separate confirmed WAL records and a fresh
// old-server/shell/asset readback between the Function and Hosting requests.
export async function prepareSuccessorRollbackRequests({
  intent,
  expected,
  envelope,
  policy,
  admission,
  baseline,
  hostingSnapshot,
  http,
  now,
}) {
  verifySignedSuccessorIntent(intent, expected, envelope, policy, now);
  assert(
    digest(admission) === intent.admissionHash &&
      digest(baseline) === intent.baselineHash &&
      hostingSnapshot?.name === intent.previousHosting &&
      admission.hostingBaselineHash === digest(hostingSnapshot),
    "SUCCESSOR_ROLLBACK_PLAN_BINDING_INVALID",
  );
  const prior = baseline.find(
    (f) => f.id === "publicDiscovery" && f.region === "us-central1",
  );
  assert(prior, "SUCCESSOR_ROLLBACK_TARGET_REQUIRED");
  const source = await verifySuccessorRollbackSource(
    admission.rollbackSource,
    prior.sourceHash,
    http,
  );
  const version = await http(HOST + hostingSnapshot.name);
  assert(
    version.name === hostingSnapshot.name &&
      version.status === "FINALIZED" &&
      same(version.config, hostingSnapshot.config),
    "SUCCESSOR_ROLLBACK_HOSTING_VERSION_DRIFT",
  );
  const active = await readSuccessorHostingFiles(
      http,
      hostingSnapshot.name,
      "ACTIVE",
    ),
    pending = await readSuccessorHostingFiles(
      http,
      hostingSnapshot.name,
      "EXPECTED",
    );
  assert(
    same(active, hostingSnapshot.files) && Object.keys(pending).length === 0,
    "SUCCESSOR_ROLLBACK_HOSTING_FILES_DRIFT",
  );
  return {
    schemaVersion: 1,
    kind: "feedcode-successor-two-request-rollback-v1",
    intentHash: digest(intent),
    sourceReferenceHash: digest(admission.rollbackSource),
    hostingBaselineHash: digest(hostingSnapshot),
    mutation: "NOT_RUN",
    requiresBetweenRequests: "VERIFIED_PRIOR_SERVER_SHELL_AND_OLD_ASSETS",
    requests: [
      {
        phase: "rollback-discovery",
        target: "functions:publicDiscovery",
        request: {
          url: `${CF}${FN}?updateMask=buildConfig.source`,
          method: "PATCH",
          body: {
            name: FN,
            buildConfig: { source: { storageSource: source.source } },
          },
          authenticated: true,
          contentType: "application/json",
        },
      },
      {
        phase: "rollback-hosting",
        target: "hosting",
        request: {
          url: `${HOST}${SITE}/releases?versionName=${encodeURIComponent(hostingSnapshot.name)}`,
          method: "POST",
          body: {},
          authenticated: true,
          contentType: "application/json",
        },
      },
    ],
  };
}

// Durable fence is mandatory for each REST mutation. It must acknowledge a
// create-only write AND exact readback before the provider request can start.
export function successorMutationAdapter({
  intent,
  expected,
  envelope,
  policy,
  admission,
  composition,
  baseline,
  candidate,
  sourceZip,
  sourceHash,
  verifySource = verifySuccessorSourceArchive,
  verifyFunctions,
  http,
  journal,
  clock = Date.now,
}) {
  assert(
    http &&
      journal?.append &&
      verifyFunctions &&
      verifySource &&
      Buffer.isBuffer(sourceZip) &&
      sourceZip.length > 0 &&
      sourceZip.length <= 32 * 1024 * 1024 &&
      hash(sourceHash),
    "SUCCESSOR_MUTATION_PORTS_REQUIRED",
  );
  const zip = Buffer.from(sourceZip),
    comp = structuredClone(composition);
  // structuredClone changes Buffer to Uint8Array; restore bounded byte copies.
  for (const map of ["raw", "objects"])
    for (const k of Object.keys(comp[map]))
      comp[map][k] = Buffer.from(comp[map][k]);
  const priorBytes = Object.fromEntries(
    Object.keys(comp.snapshot.files).map((p) => [p, comp.raw[p]]),
  );
  const nextBytes = Object.fromEntries(
    comp.retention.candidate.map((r) => {
      const p = r.path.slice("hosting".length);
      return [p, comp.raw[p]];
    }),
  );
  const rebuilt = composeSuccessorHosting(comp.snapshot, priorBytes, nextBytes);
  assert(
    same(rebuilt.retention, comp.retention) &&
      same(rebuilt.files, comp.files) &&
      same(Object.keys(rebuilt.raw).sort(), Object.keys(comp.raw).sort()) &&
      same(
        Object.keys(rebuilt.objects).sort(),
        Object.keys(comp.objects).sort(),
      ) &&
      Object.keys(rebuilt.objects).every((h) => sha256(comp.objects[h]) === h),
    "SUCCESSOR_HOSTING_COMPOSITION_DRIFT",
  );
  const partition = publicDiscoveryPartition(baseline, candidate, [
    "publicDiscovery",
  ]);
  const check = () => {
    verifySignedSuccessorIntent(intent, expected, envelope, policy, clock());
    assert(
      digest(baseline) === intent.baselineHash &&
        digest(partition) === intent.partitionHash &&
        sourceHash ===
          candidate.find((f) => f.id === "publicDiscovery")?.sourceHash &&
        digest(admission) === intent.admissionHash &&
        digest(comp.retention) === intent.retentionHash &&
        comp.snapshot.name === intent.previousHosting &&
        same(
          comp.retention,
          successorAssetUnion(
            comp.retention.previous,
            comp.retention.candidate,
          ),
        ),
      "SUCCESSOR_MUTATION_BINDING_INVALID",
    );
  };
  check();
  let hostingName = null,
    started = false,
    functionStarted = false,
    failed = false;
  const append = async (event) => {
    const entry = {
      ...event,
      intentHash: digest(intent),
      at: new Date(clock()).toISOString(),
    };
    const proof = await journal.append(entry);
    assert(
      proof?.entryHash === digest(entry) && generation(proof.generation),
      "SUCCESSOR_DURABLE_JOURNAL_REQUIRED",
    );
  };
  async function mutate(label, url, options, reference = () => null) {
    check();
    assert(!failed, "SUCCESSOR_MUTATION_UNKNOWN_RECONCILE_ONLY");
    // Signed URLs and source bytes are never persisted in the journal.
    await append({
      state: "INTENT",
      label,
      urlHash: sha256(url),
      method: options.method,
      bodyHash: Buffer.isBuffer(options.body)
        ? sha256(options.body)
        : digest(options.body ?? null),
    });
    try {
      const response = await http(url, options),
        operationRef = reference(response);
      await append({ state: "OBSERVED", label, operationRef });
      return response;
    } catch {
      failed = true;
      await append({ state: "UNKNOWN", label }).catch(() => {});
      throw Error("SUCCESSOR_MUTATION_UNKNOWN_RECONCILE_ONLY");
    }
  }
  async function assertHosting(name, files) {
    const live = await readSuccessorHosting(http);
    assert(
      live.name === name &&
        same(live.config, comp.snapshot.config) &&
        same(live.files, files),
      "SUCCESSOR_HOSTING_DRIFT",
    );
  }
  const ports = {
    async deployHostingUnion() {
      assert(!started, "SUCCESSOR_MUTATION_ALREADY_STARTED");
      started = true;
      check();
      await assertHosting(comp.snapshot.name, comp.snapshot.files);
      await verifyFunctions("baseline");
      // Only old assets are public before the union is promoted.
      await verifySuccessorPublicAssets(
        {
          raw: Object.fromEntries(
            Object.keys(comp.snapshot.files).map((p) => [p, comp.raw[p]]),
          ),
        },
        http,
      );
      const created = await mutate(
        "hosting-create",
        `${HOST}${SITE}/versions`,
        { method: "POST", body: { config: comp.snapshot.config } },
        (r) => r.name,
      );
      assert(
        version(created.name) && created.name !== comp.snapshot.name,
        "SUCCESSOR_HOSTING_NEW_VERSION_INVALID",
      );
      hostingName = created.name;
      const entries = Object.entries(comp.files),
        uploaded = new Set();
      for (let start = 0; start < entries.length; start += 1000) {
        const files = Object.fromEntries(entries.slice(start, start + 1000));
        const populated = await mutate(
          `hosting-populate-${start}`,
          `${HOST}${hostingName}:populateFiles`,
          { method: "POST", body: { files } },
        );
        const required = populated.uploadRequiredHashes ?? [],
          upload = `https://upload-firebasehosting.googleapis.com/upload/${hostingName}/files`;
        assert(
          Array.isArray(required) &&
            new Set(required).size === required.length &&
            required.every(
              (h) =>
                hash(h) &&
                Object.hasOwn(comp.objects, h) &&
                Object.values(files).includes(h),
            ) &&
            (!required.length || populated.uploadUrl === upload),
          "SUCCESSOR_HOSTING_UNKNOWN_UPLOAD_REQUIRED",
        );
        for (const h of required)
          if (!uploaded.has(h)) {
            assert(
              sha256(comp.objects[h]) === h,
              "SUCCESSOR_HOSTING_UPLOAD_BYTES_DRIFT",
            );
            await mutate(`hosting-upload-${h}`, `${upload}/${h}`, {
              method: "POST",
              body: comp.objects[h],
              contentType: "application/octet-stream",
            });
            uploaded.add(h);
          }
      }
      const finalized = await mutate(
        "hosting-finalize",
        `${HOST}${hostingName}?updateMask=status`,
        { method: "PATCH", body: { status: "FINALIZED" } },
        (r) => r.name,
      );
      assert(
        finalized.name === hostingName && finalized.status === "FINALIZED",
        "SUCCESSOR_HOSTING_NOT_FINALIZED",
      );
      await assertHosting(comp.snapshot.name, comp.snapshot.files);
      await verifyFunctions("baseline");
      await mutate(
        "hosting-release",
        `${HOST}${SITE}/releases?versionName=${encodeURIComponent(hostingName)}`,
        { method: "POST", body: {} },
        (r) => r.name ?? hostingName,
      );
      await assertHosting(hostingName, comp.files);
      await verifySuccessorPublicAssets(comp, http);
      await verifyFunctions("baseline");
      return { operationId: hostingName };
    },
    async verifyHostingUnion() {
      assert(hostingName, "SUCCESSOR_HOSTING_UNION_REQUIRED");
      await assertHosting(hostingName, comp.files);
      await verifySuccessorPublicAssets(comp, http);
    },
    async deployPublicDiscovery() {
      check();
      assert(
        hostingName && !failed && !functionStarted,
        "SUCCESSOR_HOSTING_UNION_REQUIRED",
      );
      functionStarted = true;
      await assertHosting(hostingName, comp.files);
      await verifyFunctions("baseline");
      await verifySource(zip, sourceHash);
      const upload = await mutate(
        "function-generate-upload",
        `${CF}${ROOT}/functions:generateUploadUrl`,
        { method: "POST", body: {} },
      );
      const src = upload.storageSource,
        u = new URL(upload.uploadUrl);
      assert(
        src &&
          typeof src.bucket === "string" &&
          /^[a-z0-9][a-z0-9._-]{1,220}$/.test(src.bucket) &&
          typeof src.object === "string" &&
          src.object.length <= 1024 &&
          !src.object.split("/").some((p) => !p || p === "." || p === "..") &&
          u.protocol === "https:" &&
          u.hostname === "storage.googleapis.com" &&
          !u.port &&
          !u.username &&
          !u.password &&
          !u.hash &&
          decodeURIComponent(u.pathname) === `/${src.bucket}/${src.object}`,
        "SUCCESSOR_FUNCTION_UPLOAD_SOURCE_INVALID",
      );
      await mutate("function-upload-source", upload.uploadUrl, {
        method: "PUT",
        body: zip,
        authenticated: false,
        contentType: "application/zip",
      });
      const object = `https://storage.googleapis.com/storage/v1/b/${encodeURIComponent(src.bucket)}/o/${encodeURIComponent(src.object)}`;
      const metadata = await http(object);
      assert(
        generation(metadata.generation),
        "SUCCESSOR_FUNCTION_SOURCE_GENERATION_REQUIRED",
      );
      const source = {
        bucket: src.bucket,
        object: src.object,
        generation: metadata.generation,
      };
      const bytes = await http(
        `${object}?alt=media&generation=${source.generation}`,
        { binary: true },
      );
      assert(
        Buffer.isBuffer(bytes) && sha256(bytes) === sha256(zip),
        "SUCCESSOR_FUNCTION_UPLOADED_SOURCE_DRIFT",
      );
      // Recheck immediately before the sole Function update. No config/IAM mask.
      await assertHosting(hostingName, comp.files);
      await verifyFunctions("baseline");
      const op = await mutate(
        "function-patch",
        `${CF}${FN}?updateMask=buildConfig.source`,
        {
          method: "PATCH",
          body: {
            name: FN,
            buildConfig: { source: { storageSource: source } },
          },
        },
        (r) => r.name,
      );
      assert(
        typeof op.name === "string" &&
          new RegExp(`^${ROOT}/operations/[A-Za-z0-9_-]+$`).test(op.name),
        "SUCCESSOR_FUNCTION_OPERATION_INVALID",
      );
      return { operationId: op.name };
    },
    async observeOperation(operationId) {
      assert(
        new RegExp(`^${ROOT}/operations/[A-Za-z0-9_-]+$`).test(operationId),
        "SUCCESSOR_FUNCTION_OPERATION_INVALID",
      );
      const op = await http(CF + operationId);
      assert(op.name === operationId, "SUCCESSOR_FUNCTION_OPERATION_MISMATCH");
      if (!op.done) return { operationId, state: "PENDING" };
      if (op.error) return { operationId, state: "FAILED" };
      await verifyFunctions("candidate");
      await assertHosting(hostingName, comp.files);
      await verifySuccessorPublicAssets(comp, http);
      return { operationId, state: "SUCCEEDED" };
    },
  };
  for (const name of [
    "deployHostingUnion",
    "deployPublicDiscovery",
    "verifyHostingUnion",
  ]) {
    const perform = ports[name];
    ports[name] = async (...args) => {
      assert(!failed, "SUCCESSOR_MUTATION_UNKNOWN_RECONCILE_ONLY");
      try {
        return await perform(...args);
      } catch (error) {
        failed = true;
        await append({ state: "UNKNOWN", label: name }).catch(() => {});
        throw error;
      }
    };
  }
  return ports;
}
