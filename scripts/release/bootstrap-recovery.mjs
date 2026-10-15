import { readFileSync } from "node:fs";
import { readFile, mkdtemp, writeFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import os from "node:os";
import path from "node:path";
import { assert, canonical, sha256, PROJECT } from "./core.mjs";
import { validateRuntimeContract, BUILD_SERVICE_ACCOUNT } from "./runtime.mjs";
import {
  discoverInvokerMapping,
  expectedInvokerMapping,
} from "./recovery-invoker-map.mjs";
const execute = promisify(execFile);
const reconciled = new WeakSet();
export function requireReconciledRecovery(value) {
  assert(reconciled.has(value), "RECONCILED_RECOVERY_HANDLE_REQUIRED");
  return value;
}
export const RECOVERY_RECORD_SHA256 =
  "51d41f1d9b0f732c1d4fadd0c33825cad66cdc6beec1a367295ef80760db28d0";
export const normalizeResource = (value) =>
  typeof value === "string"
    ? value.replace(/^projects\/295420145391\//, "projects/satsuniccode/")
    : value;
export const functionFilesDigest = (m) =>
  sha256(canonical(m.files.filter((f) => f.path.startsWith("functions/"))));
export function functionProjection(f) {
  return {
    name: normalizeResource(f.name),
    state: f.state,
    environment: f.environment,
    build: {
      reference: normalizeResource(f.buildConfig?.build),
      runtime: f.buildConfig?.runtime,
      entryPoint: f.buildConfig?.entryPoint,
      serviceAccount: normalizeResource(f.buildConfig?.serviceAccount),
      source: f.buildConfig?.source,
      provenance: f.buildConfig?.sourceProvenance,
      dockerRepository: normalizeResource(f.buildConfig?.dockerRepository),
    },
    serviceConfig: f.serviceConfig ?? {},
  };
}
export function operationProjection(o) {
  return {
    name: normalizeResource(o.name),
    done: o.done,
    errorCode: o.error?.code,
    target: normalizeResource(o.metadata?.target),
    verb: o.metadata?.verb,
    type: o.metadata?.operationType,
    request: o.metadata?.requestResource,
  };
}
export function buildProjection(b) {
  return {
    name: normalizeResource(b.name),
    id: b.id,
    status: b.status,
    serviceAccount: normalizeResource(b.serviceAccount),
    finishTime: b.finishTime,
    failureType: b.failureInfo?.type,
    steps: b.steps?.map((s) => ({ name: s.name, status: s.status })),
    functionTarget: b.substitutions?._GOOGLE_FUNCTION_TARGET,
    tags: b.tags,
  };
}
export const metadataDigest = (s) =>
  sha256(
    canonical({
      functions: s.functions
        .map(functionProjection)
        .sort((a, b) => a.name.localeCompare(b.name)),
      operations: s.operations
        .map(operationProjection)
        .sort((a, b) => a.name.localeCompare(b.name)),
      builds: s.builds
        .map(buildProjection)
        .sort((a, b) => a.name.localeCompare(b.name)),
      other: Object.fromEntries(
        [
          "runServices",
          "runOperations",
          "eventTriggers",
          "eventOperations",
          "schedulerJobs",
        ].map((k) => [
          k,
          [...(s[k] ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
        ]),
      ),
    }),
  );
export async function loadRecoveryRecord(root) {
  let bytes;
  try {
    bytes = await readFile(path.join(root, "config/bootstrap-recovery.json"));
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  assert(
    sha256(bytes) === RECOVERY_RECORD_SHA256,
    "RECOVERY_RECORD_HASH_MISMATCH",
  );
  return JSON.parse(bytes.toString("utf8"));
}
export function validateRecoveryRecord(record, m, now = Date.now()) {
  assert(
    record?.schemaVersion === 1 &&
      record.project === PROJECT &&
      record.projectNumber === "295420145391" &&
      record.region === "us-central1",
    "RECOVERY_TARGET_INVALID",
  );
  assert(
    Number.isSafeInteger(record.priorRunId) &&
      record.priorRunId > 0 &&
      /^[a-f0-9]{40}$/.test(record.priorRevision) &&
      record.priorRunAttempt === 1,
    "RECOVERY_PRIOR_RUN_INVALID",
  );
  assert(
    record.payloadHash === m.payloadHash &&
      record.productionConfigHash === m.productionConfigHash &&
      record.productionSourceHash === m.productionSourceHash &&
      record.runnerSourceHash === m.runnerSourceHash &&
      record.functionFilesDigest === functionFilesDigest(m),
    "RECOVERY_CANDIDATE_MISMATCH",
  );
  const start = Date.parse(record.observedAt),
    expiry = Date.parse(record.expiresAt);
  assert(
    start <= now && expiry > now && expiry - start <= 86400000,
    "RECOVERY_RECORD_NOT_FRESH",
  );
  assert(
    record.resources?.length === 76 &&
      m.functions.length === 76 &&
      new Set(record.resources.map((x) => x.name)).size === 76,
    "RECOVERY_RESOURCE_INVENTORY_INVALID",
  );
  assert(
    record.declarations &&
      sha256(
        canonical(
          expectedInvokerMapping(
            Object.fromEntries(
              Object.entries(record.declarations).map(([id, __endpoint]) => [
                id,
                { __endpoint },
              ]),
            ),
            m,
          ),
        ),
      ) === record.invokerMappingHash,
    "RECOVERY_DECLARATION_HASH_MISMATCH",
  );
  assert(
    /^[a-f0-9]{64}$/.test(record.snapshotDigest) &&
      /^[a-f0-9]{64}$/.test(record.invokerMappingHash) &&
      /^sha256:[a-f0-9]{64}$/.test(record.journalArtifactDigest),
    "RECOVERY_DIGEST_INVALID",
  );
  return record;
}
function validateSource(source) {
  assert(
    source &&
      [
        "gcf-v2-sources-295420145391-us-central1",
        "gcf-v2-uploads-295420145391-us-central1",
      ].includes(source.bucket) &&
      typeof source.object === "string" &&
      !/[\r\n\0]/.test(source.object) &&
      /^[0-9]+$/.test(String(source.generation)),
    "RECOVERY_SOURCE_REFERENCE_INVALID",
  );
}
export function validateFailedInventory(record, snapshot, m, environment) {
  assert(
    snapshot.functions.length === 76 &&
      snapshot.operations.length === 76 &&
      snapshot.builds.length === 76,
    "RECOVERY_RESOURCE_COUNT_MISMATCH",
  );
  for (const key of ["functions", "operations", "builds"])
    assert(
      new Set(snapshot[key].map((x) => normalizeResource(x.name))).size ===
        snapshot[key].length,
      "RECOVERY_DUPLICATE_RESOURCE",
    );
  assert(
    metadataDigest(snapshot) === record.snapshotDigest,
    "RECOVERY_PROVIDER_SNAPSHOT_DRIFT",
  );
  const platform = [
    "EVENTARC_CLOUD_EVENT_SOURCE",
    "FIREBASE_CONFIG",
    "FUNCTION_REGION",
    "FUNCTION_SIGNATURE_TYPE",
    "FUNCTION_TARGET",
    "GCLOUD_PROJECT",
    "LOG_EXECUTION_ID",
  ];
  for (const expected of m.functions) {
    const name = `projects/${PROJECT}/locations/us-central1/functions/${expected.id}`;
    const f = snapshot.functions.find(
      (f) => normalizeResource(f.name) === name,
    );
    const pinned = record.resources.find((r) => r.name === name);
    assert(
      f &&
        pinned &&
        f.state === "FAILED" &&
        f.environment === "GEN_2" &&
        Object.keys(f.serviceConfig ?? {}).length === 0,
      "RECOVERY_NOT_FAILED_CREATE",
    );
    assert(
      normalizeResource(f.buildConfig?.build) === pinned.build &&
        f.buildConfig.runtime === "nodejs22" &&
        f.buildConfig.entryPoint === expected.id &&
        normalizeResource(f.buildConfig.serviceAccount) ===
          BUILD_SERVICE_ACCOUNT,
      "RECOVERY_FUNCTION_BUILD_MISMATCH",
    );
    const source = f.buildConfig.sourceProvenance?.resolvedStorageSource;
    validateSource(source);
    assert(
      canonical(source) === canonical(pinned.source) &&
        canonical(f.buildConfig.source?.storageSource) === canonical(source),
      "RECOVERY_SOURCE_ASSOCIATION_MISMATCH",
    );
    const op = snapshot.operations.find(
      (o) => normalizeResource(o.name) === pinned.operation,
    );
    assert(
      op?.done === true &&
        op.error?.code === 13 &&
        normalizeResource(op.metadata?.target) === name &&
        op.metadata.verb === "create" &&
        op.metadata.operationType === "CREATE_FUNCTION",
      "RECOVERY_ORIGINAL_OPERATION_MISMATCH",
    );
    const request = op.metadata.requestResource;
    assert(
      normalizeResource(request?.name) === name &&
        request.environment === "GEN_2" &&
        request.buildConfig?.runtime === "nodejs22" &&
        request.buildConfig.entryPoint === expected.id &&
        normalizeResource(request.buildConfig.serviceAccount) ===
          BUILD_SERVICE_ACCOUNT,
      "RECOVERY_REQUEST_BUILD_MISMATCH",
    );
    validateSource(request.buildConfig.source?.storageSource);
    assert(
      canonical(request.buildConfig.source.storageSource) ===
        canonical(pinned.uploadSource),
      "RECOVERY_UPLOADED_SOURCE_DRIFT",
    );
    const c = request.serviceConfig;
    validateRuntimeContract(
      {
        serviceAccount: c?.serviceAccountEmail,
        minInstances: c?.minInstanceCount ?? 0,
        maxInstances: c?.maxInstanceCount,
        concurrency: c?.maxInstanceRequestConcurrency,
      },
      expected.id,
    );
    assert(
      !c.secretEnvironmentVariables?.length && !c.secretVolumes?.length,
      "RECOVERY_SECRET_MOUNT_FORBIDDEN",
    );
    const env = c.environmentVariables ?? {};
    assert(
      Object.entries(environment).every(([k, v]) => env[k] === v) &&
        Object.keys(env).every(
          (k) => Object.hasOwn(environment, k) || platform.includes(k),
        ),
      "RECOVERY_REQUEST_ENV_MISMATCH",
    );
    assert(
      env.FUNCTION_TARGET === expected.id &&
        env.FUNCTION_REGION === "us-central1" &&
        env.GCLOUD_PROJECT === PROJECT,
      "RECOVERY_PLATFORM_ENV_MISMATCH",
    );
    const cfg = JSON.parse(env.FIREBASE_CONFIG);
    assert(
      cfg.projectId === PROJECT &&
        canonical(Object.keys(cfg).sort()) ===
          canonical(["databaseURL", "projectId", "storageBucket"]) &&
        cfg.databaseURL === record.databaseUrl &&
        cfg.storageBucket === record.storageBucket,
      "RECOVERY_FIREBASE_CONFIG_INVALID",
    );
    const decl = record.declarations[expected.id];
    assert(decl, "RECOVERY_DECLARATION_MISSING");
    if (decl.eventTrigger) {
      const event = request.eventTrigger;
      const filters = [
        ...Object.entries(decl.eventTrigger.eventFilters ?? {}).map(
          ([attribute, value]) => ({ attribute, value }),
        ),
        ...Object.entries(decl.eventTrigger.eventFilterPathPatterns ?? {}).map(
          ([attribute, value]) => ({
            attribute,
            value,
            operator: "match-path-pattern",
          }),
        ),
      ].sort((a, b) => a.attribute.localeCompare(b.attribute));
      assert(
        event?.eventType === decl.eventTrigger.eventType &&
          event.triggerRegion === record.eventRegion &&
          event.serviceAccountEmail === c.serviceAccountEmail &&
          canonical(
            [...event.eventFilters].sort((a, b) =>
              a.attribute.localeCompare(b.attribute),
            ),
          ) === canonical(filters) &&
          event.retryPolicy === "RETRY_POLICY_DO_NOT_RETRY",
        "RECOVERY_EVENT_DECLARATION_MISMATCH",
      );
    } else assert(!request.eventTrigger, "RECOVERY_UNEXPECTED_EVENT_TRIGGER");
    const b = snapshot.builds.find(
      (b) => normalizeResource(b.name) === pinned.build,
    );
    assert(
      b?.status === "FAILURE" &&
        normalizeResource(b.serviceAccount) === BUILD_SERVICE_ACCOUNT &&
        b.failureInfo?.type === "USER_BUILD_STEP" &&
        canonical(b.steps?.map((s) => s.status)) ===
          canonical(["SUCCESS", "SUCCESS", "FAILURE"]) &&
        b.substitutions?._GOOGLE_FUNCTION_TARGET === expected.id &&
        b.tags?.includes("service_" + expected.id.toLowerCase()),
      "RECOVERY_BUILD_FAILURE_ASSOCIATION_INVALID",
    );
  }
  const targets = new Set(m.functions.map((f) => f.id.toLowerCase()));
  assert(
    !snapshot.runServices.some((s) => targets.has(s.name.split("/").at(-1))),
    "RECOVERY_SERVING_SERVICE_FORBIDDEN",
  );
  assert(
    snapshot.runOperations.every((o) => o.done === true) &&
      snapshot.eventOperations.every((o) => o.done === true),
    "RECOVERY_BUSY_OPERATION",
  );
  assert(
    !snapshot.eventTriggers.some((t) =>
      targets.has(t.destination?.cloudRun?.service),
    ) &&
      !snapshot.schedulerJobs.some((j) =>
        j.name.endsWith(
          "/firebase-schedule-recoverDsaExecutionsV1-us-central1",
        ),
      ),
    "RECOVERY_EXISTING_TRIGGER_OR_SCHEDULE",
  );
  return true;
}
export async function validateSourceArchive(bytes, m, executePort = execute) {
  assert(
    Buffer.isBuffer(bytes) &&
      bytes.length > 0 &&
      bytes.length <= 32 * 1024 * 1024,
    "RECOVERY_ARCHIVE_SIZE_INVALID",
  );
  const dir = await mkdtemp(path.join(os.tmpdir(), "bootstrap-source-"));
  try {
    const file = path.join(dir, "source.zip");
    await writeFile(file, bytes, { mode: 0o600 });
    const { stdout } = await executePort("unzip", ["-Z1", file], {
      encoding: "utf8",
      timeout: 10000,
      maxBuffer: 1024 * 1024,
    });
    const names = stdout.split("\n").filter((x) => x && !x.endsWith("/"));
    const expected = m.files.filter((x) => x.path.startsWith("functions/"));
    assert(
      canonical(names.sort()) ===
        canonical(expected.map((x) => x.path.slice(10)).sort()),
      "RECOVERY_ARCHIVE_INVENTORY_MISMATCH",
    );
    for (const f of expected) {
      const { stdout: data } = await executePort(
        "unzip",
        ["-p", file, f.path.slice(10)],
        { encoding: "buffer", timeout: 10000, maxBuffer: 32 * 1024 * 1024 },
      );
      assert(sha256(data) === f.sha256, "RECOVERY_ARCHIVE_HASH_MISMATCH");
    }
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
export async function boundedRecoveryList(url, field, ports) {
  const rows = [];
  let token = "";
  for (let page = 0; page < 10; page++) {
    const next = new URL(url);
    if (token) next.searchParams.set("pageToken", token);
    const data = await ports.request(next.href);
    assert(Array.isArray(data[field] ?? []), "RECOVERY_LIST_INVALID");
    rows.push(...(data[field] ?? []));
    assert(rows.length <= 1000, "RECOVERY_METADATA_LIMIT");
    if (!data.nextPageToken) return rows;
    assert(
      typeof data.nextPageToken === "string" &&
        data.nextPageToken.length <= 2048,
      "RECOVERY_PAGE_TOKEN_INVALID",
    );
    token = data.nextPageToken;
  }
  throw Error("RECOVERY_PAGINATION_LIMIT");
}
const RECOVERY_READ_PHASES = new Set([
  "ISSUER_PROJECT",
  "ISSUER_BILLING",
  "ISSUER_SERVICES",
  "ISSUER_FUNCTIONS",
  "ISSUER_AUTH",
  "ISSUER_DEFAULT_BUCKET",
  "ISSUER_STORAGE",
  "ISSUER_DATABASES",
  "ISSUER_FIRESTORE",
  "ISSUER_HOSTING",
  "ISSUER_RULES",

  "FUNCTIONS",
  "OPERATIONS",
  "BUILDS",
  "RUNSERVICES",
  "RUNOPERATIONS",
  "EVENTTRIGGERS",
  "EVENTOPERATIONS",
  "SCHEDULERJOBS",
  "DATABASE_RULES",
  "HOSTING",
  "RULES",
  "INDEXES",
  "SOURCE_ARCHIVE",
]);
export async function recoveryReadPhase(phase, read) {
  assert(RECOVERY_READ_PHASES.has(phase), "RECOVERY_READ_PHASE_INVALID");
  try {
    return await read();
  } catch (error) {
    const code = /^PROVIDER_HTTP_[1-5][0-9]{2}$/.test(error?.message ?? "")
      ? error.message
      : "READ_FAILED";
    throw Error(`RECOVERY_${phase}_${code}`);
  }
}
export async function readRecoverySnapshot(record, ports) {
  const base = `projects/${PROJECT}/locations/us-central1`;
  const event = `projects/${PROJECT}/locations/${record.eventRegion}`;
  const queries = [
    [
      "functions",
      `https://cloudfunctions.googleapis.com/v2/projects/${PROJECT}/locations/-/functions?pageSize=100`,
      "functions",
    ],
    [
      "operations",
      `https://cloudfunctions.googleapis.com/v2/${base}/operations?pageSize=100`,
      "operations",
    ],
    [
      "builds",
      `https://cloudbuild.googleapis.com/v1/${base}/builds?pageSize=100&fields=builds(id,name,status,serviceAccount,finishTime,failureInfo(type),steps(name,status),substitutions,tags),nextPageToken`,
      "builds",
    ],
    [
      "runServices",
      `https://run.googleapis.com/v2/${base}/services?pageSize=100&showDeleted=false&fields=services(name),nextPageToken`,
      "services",
    ],
    [
      "runOperations",
      `https://run.googleapis.com/v2/${base}/operations?fields=operations(name,done),nextPageToken`,
      "operations",
    ],
    [
      "eventTriggers",
      `https://eventarc.googleapis.com/v1/${event}/triggers?pageSize=100&fields=triggers(name,destination(cloudRun)),nextPageToken`,
      "triggers",
    ],
    [
      "eventOperations",
      `https://eventarc.googleapis.com/v1/${event}/operations?fields=operations(name,done),nextPageToken`,
      "operations",
    ],
    [
      "schedulerJobs",
      `https://cloudscheduler.googleapis.com/v1/${base}/jobs?pageSize=100&fields=jobs(name),nextPageToken`,
      "jobs",
    ],
  ];
  return Object.fromEntries(
    await Promise.all(
      queries.map(async ([key, url, field]) => {
        const rows = await recoveryReadPhase(key.toUpperCase(), () =>
          boundedRecoveryList(url, field, ports),
        );
        return [key, rows];
      }),
    ),
  );
}
export async function reconcileBootstrapRecovery(
  m,
  root,
  candidate,
  ports,
  recordOverride,
  now = Date.now(),
) {
  const record = recordOverride ?? (await loadRecoveryRecord(root));
  if (!record) {
    const functions = await ports.listAll(
      `https://cloudfunctions.googleapis.com/v2/projects/${PROJECT}/locations/-/functions?pageSize=100&fields=functions(name,state),nextPageToken`,
      "functions",
    );
    assert(!functions.length, "BOOTSTRAP_ALREADY_STARTED_RECONCILE_FIRST");
    return null;
  }
  validateRecoveryRecord(record, m, now);
  const environment = Object.fromEntries(
    (await readFile(path.join(candidate, "runtime/backend.env"), "utf8"))
      .trim()
      .split("\n")
      .map((x) => {
        const i = x.indexOf("=");
        return [x.slice(0, i), x.slice(i + 1)];
      }),
  );
  const snapshot = await readRecoverySnapshot(record, ports);
  validateFailedInventory(record, snapshot, m, environment);
  await ports.readPriorJournal(record);
  assert(
    (await recoveryReadPhase("HOSTING", () => ports.currentHosting())) ===
      record.previousHosting,
    "RECOVERY_HOSTING_DRIFT",
  );
  for (const [service, ruleset] of Object.entries(record.previousRules))
    assert(
      (await recoveryReadPhase("RULES", () => ports.ruleRelease(service)))
        .rulesetName === ruleset,
      "RECOVERY_RULES_DRIFT",
    );
  const db = await recoveryReadPhase("DATABASE_RULES", () =>
    ports.request(record.databaseUrl + "/.settings/rules.json", {
      binary: true,
    }),
  );
  assert(
    sha256(db) === record.databaseRulesSha256,
    "RECOVERY_DATABASE_RULES_DRIFT",
  );
  await recoveryReadPhase("INDEXES", () => ports.verifyIndexes(candidate));
  const mapping = (ports.discoverInvokerMapping ?? discoverInvokerMapping)(
    candidate,
    m,
  );
  assert(
    sha256(canonical(mapping)) === record.invokerMappingHash,
    "RECOVERY_SOURCE_INVOKER_DRIFT",
  );
  const validated = new Set();
  const references = new Map();
  for (const resource of record.resources)
    for (const source of [resource.source, resource.uploadSource])
      references.set(canonical(source), {
        source,
        sha: resource.archiveSha256,
      });
  for (const { source, sha } of references.values()) {
    validateSource(source);
    const bytes = await recoveryReadPhase("SOURCE_ARCHIVE", () =>
      ports.request(
        `https://storage.googleapis.com/storage/v1/b/${source.bucket}/o/${encodeURIComponent(source.object)}?alt=media&generation=${source.generation}`,
        { binary: true },
      ),
    );
    const hash = sha256(bytes);
    assert(hash === sha, "RECOVERY_PINNED_ARCHIVE_DRIFT");
    if (!validated.has(hash)) {
      await validateSourceArchive(bytes, m, ports.execute);
      validated.add(hash);
    }
  }
  const result = Object.freeze({
    schemaVersion: 1,
    kind: "reconciled-failed-create",
    recordHash: RECOVERY_RECORD_SHA256,
    snapshotDigest: record.snapshotDigest,
    priorRunId: record.priorRunId,
    priorRevision: record.priorRevision,
    payloadHash: m.payloadHash,
    failedFunctionCount: 76,
    invokerMappingHash: record.invokerMappingHash,
    recordExpiresAt: record.expiresAt,
  });
  reconciled.add(result);
  return result;
}
function pinnedRecordSync() {
  const bytes = readFileSync(
    new URL("../../config/bootstrap-recovery.json", import.meta.url),
  );
  assert(
    sha256(bytes) === RECOVERY_RECORD_SHA256,
    "RECOVERY_RECORD_HASH_MISMATCH",
  );
  return JSON.parse(bytes.toString("utf8"));
}
export function validateRecoveryBinding(
  value,
  m,
  now = Date.now(),
  record = pinnedRecordSync(),
) {
  validateRecoveryRecord(record, m, now);
  assert(
    value?.schemaVersion === 1 &&
      value.kind === "reconciled-failed-create" &&
      value.recordHash === RECOVERY_RECORD_SHA256 &&
      value.snapshotDigest === record.snapshotDigest &&
      value.priorRunId === record.priorRunId &&
      value.priorRevision === record.priorRevision &&
      value.payloadHash === m.payloadHash &&
      value.failedFunctionCount === 76 &&
      value.invokerMappingHash === record.invokerMappingHash &&
      value.recordExpiresAt === record.expiresAt,
    "RECOVERY_SIGNED_BINDING_INVALID",
  );
  return value;
}
