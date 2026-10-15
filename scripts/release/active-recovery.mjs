import { readFileSync } from "node:fs";
import { readFile as readBytes } from "node:fs/promises";
import path from "node:path";
import { assert, canonical, sha256, PROJECT } from "./core.mjs";
import {
  functionProjection,
  buildProjection,
  normalizeResource,
  functionFilesDigest,
  boundedRecoveryList,
  RECOVERY_RECORD_SHA256,
  loadRecoveryRecord,
  recoveryReadPhase,
} from "./bootstrap-recovery.mjs";
import { BUILD_SERVICE_ACCOUNT, runtimeContractFor } from "./runtime.mjs";
import { discoverInvokerMapping } from "./recovery-invoker-map.mjs";
import { invokerPolicy, policyShape } from "./invoker-policy.mjs";
import { validateEventDestination } from "./event-destination.mjs";
export const ACTIVE_RECORD_SHA256 =
  "0cefa13a0cf8af55d7670fd114a5ce0c2b4e1de20dd0e9b5baf9c2da99a332e6";
const handles = new WeakSet();
export function requireActiveRecovery(value) {
  assert(handles.has(value), "ACTIVE_RECOVERY_HANDLE_REQUIRED");
  return value;
}
export async function loadActiveRecord(root) {
  let bytes;
  try {
    bytes = await readBytes(
      path.join(root, "config/bootstrap-active-recovery.json"),
    );
  } catch (e) {
    if (e.code === "ENOENT") return null;
    throw e;
  }
  assert(sha256(bytes) === ACTIVE_RECORD_SHA256, "ACTIVE_RECORD_HASH_MISMATCH");
  return JSON.parse(bytes);
}
export const activeFunctionProjection = (f) => ({
  ...functionProjection(f),
  eventTrigger: f.eventTrigger
    ? {
        ...f.eventTrigger,
        eventFilters: [...(f.eventTrigger.eventFilters ?? [])].sort((a, b) =>
          canonical(a).localeCompare(canonical(b)),
        ),
      }
    : undefined,
  labels: f.labels,
});
export const runProjection = (r) => ({
  name: normalizeResource(r.name),
  uid: r.uid,
  latestReadyRevision: normalizeResource(r.latestReadyRevision),
  invokerIamDisabled: r.invokerIamDisabled ?? false,
  template: r.template,
  reconciling: r.reconciling ?? false,
  generation: r.generation,
  observedGeneration: r.observedGeneration,
  ready: r.terminalCondition?.state,
});
export const scheduleProjection = (j) => ({
  name: j.name,
  schedule: j.schedule,
  timeZone: j.timeZone,
  httpTarget: j.httpTarget,
  retryConfig: j.retryConfig,
  attemptDeadline: j.attemptDeadline,
  state: j.state,
});
const opProjection = (o) => ({
  name: normalizeResource(o.name),
  done: o.done,
  errorCode: o.error?.code,
  target: normalizeResource(o.metadata?.target),
  verb: o.metadata?.verb,
  type: o.metadata?.operationType,
});
export function activeRows(s) {
  return s.functions
    .map((f) => {
      const service = s.services.find(
        (x) => normalizeResource(x.function) === normalizeResource(f.name),
      );
      assert(service, "ACTIVE_SERVICE_MISSING");
      const r = service.service;
      return {
        name: normalizeResource(f.name),
        functionHash: sha256(canonical(activeFunctionProjection(f))),
        service: normalizeResource(f.serviceConfig?.service),
        runHash: sha256(canonical(runProjection(r))),
        policyHash: sha256(canonical(service.policy)),
        uid: r.uid,
        revision: normalizeResource(r.latestReadyRevision),
        build: normalizeResource(f.buildConfig?.build),
        source: f.buildConfig?.sourceProvenance?.resolvedStorageSource,
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}
export function activeSnapshotProjection(s) {
  const sorted = (rows) => rows.sort((a, b) => a.name.localeCompare(b.name));
  return {
    resources: activeRows(s),
    functionOperations: sorted(s.functionOperations.map(opProjection)),
    runOperations: sorted(s.runOperations.map(opProjection)),
    eventOperations: sorted(s.eventOperations.map(opProjection)),
    builds: sorted(s.builds.map(buildProjection)),
    triggers: sorted(
      s.triggers.map((t) => ({
        name: t.name,
        serviceAccount: t.serviceAccount,
        destination: t.destination,
        eventFilters: [...(t.eventFilters ?? [])].sort((a, b) =>
          canonical(a).localeCompare(canonical(b)),
        ),
        uid: t.uid,
        transport: t.transport,
        conditions: t.conditions,
      })),
    ),
    schedules: sorted(s.schedules.map(scheduleProjection)),
    runNames: [...s.runNames].map(normalizeResource).sort(),
  };
}
export const activeSnapshotDigest = (s) =>
  sha256(canonical(activeSnapshotProjection(s)));
export function validateActiveRecord(r, m, now = Date.now()) {
  assert(
    r?.supersedesFailedRecordSha256 === RECOVERY_RECORD_SHA256,
    "ACTIVE_SUPERSESSION_INVALID",
  );
  assert(
    r?.schemaVersion === 1 &&
      r.kind === "active-functions-pending-invokers" &&
      r.project === PROJECT &&
      r.projectNumber === "295420145391" &&
      r.region === "us-central1" &&
      r.eventRegion === "asia-southeast1",
    "ACTIVE_RECORD_TARGET_INVALID",
  );
  assert(
    r.payloadHash === m.payloadHash &&
      r.productionConfigHash === m.productionConfigHash &&
      r.productionSourceHash === m.productionSourceHash &&
      r.runnerSourceHash === m.runnerSourceHash &&
      r.functionFilesDigest === functionFilesDigest(m),
    "ACTIVE_RECORD_CANDIDATE_MISMATCH",
  );
  assert(
    Date.parse(r.observedAt) <= now &&
      Date.parse(r.expiresAt) > now &&
      Date.parse(r.expiresAt) - Date.parse(r.observedAt) <= 86400000,
    "ACTIVE_RECORD_NOT_FRESH",
  );
  assert(
    r.priorRunId === 38764120109 &&
      r.priorRevision === "fd2fdf7e91020bf4dec249d5cba6a637de84c2d0" &&
      r.priorRunAttempt === 1 &&
      r.journalArtifactId === 11988238449 &&
      r.journalArtifactDigest ===
        "sha256:5854a43e8517f3db93e6484b55f90c74941b490ff90d1098be3bf3d0483dbadb",
    "ACTIVE_INCIDENT_LINEAGE_INVALID",
  );
  assert(
    r.resources?.length === 76 &&
      m.functions.length === 76 &&
      canonical(r.resources.map((x) => x.name).sort()) ===
        canonical(
          m.functions
            .map(
              (x) =>
                `projects/${PROJECT}/locations/us-central1/functions/${x.id}`,
            )
            .sort(),
        ),
    "ACTIVE_RESOURCE_INVENTORY_INVALID",
  );
  assert(
    /^[a-f0-9]{64}$/.test(r.snapshotDigest) &&
      /^[a-f0-9]{64}$/.test(r.invokerMappingHash) &&
      r.verifiedInvokers?.length === 21,
    "ACTIVE_RECORD_DIGEST_INVALID",
  );
  return r;
}
export function validateActiveInventory(r, s, m) {
  assert(
    s.functions.length === 76 &&
      s.services.length === 76 &&
      new Set(s.functions.map((f) => f.name)).size === 76,
    "ACTIVE_FUNCTION_COUNT_INVALID",
  );
  assert(
    canonical(activeRows(s)) === canonical(r.resources) &&
      activeSnapshotDigest(s) === r.snapshotDigest,
    "ACTIVE_PROVIDER_SNAPSHOT_DRIFT",
  );
  assert(
    canonical(s.runNames.map(normalizeResource).sort()) ===
      canonical(r.resources.map((x) => x.service).sort()),
    "ACTIVE_EXTRA_RUN_SERVICE",
  );
  for (const f of s.functions) {
    const id = f.name.split("/").at(-1),
      entry = r.resources.find((x) => x.name === normalizeResource(f.name));
    const b = s.builds.find((b) => normalizeResource(b.name) === entry.build);
    const sr = s.services.find(
      (x) => normalizeResource(x.function) === normalizeResource(f.name),
    );
    const run = sr.service;
    assert(
      f.state === "ACTIVE" &&
        f.environment === "GEN_2" &&
        f.buildConfig.runtime === "nodejs22" &&
        f.buildConfig.entryPoint === id &&
        normalizeResource(f.buildConfig.serviceAccount) ===
          BUILD_SERVICE_ACCOUNT &&
        b?.status === "SUCCESS" &&
        normalizeResource(b.serviceAccount) === BUILD_SERVICE_ACCOUNT,
      "ACTIVE_FUNCTION_BUILD_INVALID",
    );
    assert(
      run.uid === entry.uid &&
        normalizeResource(run.name) === entry.service &&
        run.reconciling !== true &&
        run.invokerIamDisabled !== true &&
        run.generation === run.observedGeneration &&
        run.terminalCondition?.state === "CONDITION_SUCCEEDED" &&
        run.template?.serviceAccount ===
          runtimeContractFor(id).serviceAccount &&
        normalizeResource(f.serviceConfig.service) === entry.service,
      "ACTIVE_RUN_IDENTITY_INVALID",
    );
    assert(
      normalizeResource(f.serviceConfig.revision) === entry.revision ||
        f.serviceConfig.revision === entry.revision.split("/").at(-1),
      "ACTIVE_REVISION_MISMATCH",
    );
  }
  for (const key of ["functionOperations", "runOperations", "eventOperations"])
    assert(
      s[key].every((o) => o.done === true),
      "ACTIVE_BUSY_OPERATION",
    );
  assert(
    s.builds.every((b) =>
      ["SUCCESS", "FAILURE", "CANCELLED", "EXPIRED", "TIMEOUT"].includes(
        b.status,
      ),
    ),
    "ACTIVE_BUSY_BUILD",
  );
  const updates = s.functionOperations.filter(
    (o) => o.metadata?.verb === "update",
  );
  assert(
    updates.length === 76 &&
      updates.every((o) => !o.error) &&
      canonical(
        updates.map((o) => normalizeResource(o.metadata.target)).sort(),
      ) === canonical(r.resources.map((x) => x.name).sort()),
    "ACTIVE_UPDATE_LINEAGE_INVALID",
  );
  return true;
}
export async function readActiveSnapshot(r, ports) {
  const queries = [
    [
      "functions",
      "https://cloudfunctions.googleapis.com/v2/projects/satsuniccode/locations/-/functions?pageSize=100",
      "functions",
    ],
    [
      "functionOperations",
      "https://cloudfunctions.googleapis.com/v2/projects/satsuniccode/locations/us-central1/operations?pageSize=100",
      "operations",
    ],
    [
      "runOperations",
      "https://run.googleapis.com/v2/projects/satsuniccode/locations/us-central1/operations?fields=operations(name,done,error(code)),nextPageToken",
      "operations",
    ],
    [
      "eventOperations",
      "https://eventarc.googleapis.com/v1/projects/satsuniccode/locations/asia-southeast1/operations?fields=operations(name,done,error(code)),nextPageToken",
      "operations",
    ],
    [
      "builds",
      "https://cloudbuild.googleapis.com/v1/projects/satsuniccode/locations/us-central1/builds?pageSize=100&fields=builds(id,name,status,serviceAccount,finishTime,failureInfo(type),substitutions,tags),nextPageToken",
      "builds",
    ],
    [
      "triggers",
      "https://eventarc.googleapis.com/v1/projects/satsuniccode/locations/asia-southeast1/triggers?pageSize=100",
      "triggers",
    ],
    [
      "schedules",
      "https://cloudscheduler.googleapis.com/v1/projects/satsuniccode/locations/us-central1/jobs?pageSize=100",
      "jobs",
    ],
    [
      "runNames",
      "https://run.googleapis.com/v2/projects/satsuniccode/locations/us-central1/services?pageSize=100&showDeleted=false&fields=services(name),nextPageToken",
      "services",
    ],
  ];
  const snapshot = Object.fromEntries(
    await Promise.all(
      queries.map(async ([key, url, field]) => [
        key,
        await boundedRecoveryList(url, field, ports),
      ]),
    ),
  );
  snapshot.runNames = snapshot.runNames.map((x) => x.name);
  assert(snapshot.functions.length === 76, "ACTIVE_FUNCTION_COUNT_INVALID");
  const services = Array(snapshot.functions.length);
  let cursor = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (cursor < snapshot.functions.length) {
        const i = cursor++,
          f = snapshot.functions[i],
          name = normalizeResource(f.serviceConfig?.service);
        assert(
          /^projects\/satsuniccode\/locations\/us-central1\/services\/[a-z][a-z0-9-]*$/.test(
            name,
          ),
          "ACTIVE_SERVICE_REFERENCE_INVALID",
        );
        const service = await ports.request(
          "https://run.googleapis.com/v2/" +
            name +
            "?fields=name,uid,latestReadyRevision,invokerIamDisabled,template,reconciling,terminalCondition,generation,observedGeneration",
        );
        const policy = await ports.request(
          "https://run.googleapis.com/v2/" +
            name +
            ":getIamPolicy?options.requestedPolicyVersion=3",
        );
        services[i] = { function: f.name, service, policy };
      }
    }),
  );
  snapshot.services = services;
  return snapshot;
}
export async function reconcileActiveRecovery(
  m,
  root,
  candidate,
  ports,
  rOverride,
  now = Date.now(),
) {
  const r = rOverride ?? (await loadActiveRecord(root));
  assert(r, "ACTIVE_RECORD_REQUIRED");
  validateActiveRecord(r, m, now);
  const s = await readActiveSnapshot(r, ports);
  validateActiveInventory(r, s, m);
  await ports.verifyFunctions(m, candidate);
  const mapping = (ports.discoverInvokerMapping ?? discoverInvokerMapping)(
    candidate,
    m,
  );
  assert(
    sha256(canonical(mapping)) === r.invokerMappingHash,
    "ACTIVE_INVOKER_DECLARATION_DRIFT",
  );
  for (const row of mapping) {
    const sr = s.services.find((x) => x.function.split("/").at(-1) === row.id);
    invokerPolicy(sr.policy, row);
    assert(sr.service.invokerIamDisabled !== true, "ACTIVE_IAM_DISABLED");
  }
  const worker = s.functions.find((f) =>
    f.name.endsWith("/dispatchDsaExecutionV1"),
  );
  assert(
    worker.serviceConfig.serviceAccountEmail ===
      runtimeContractFor("dispatchDsaExecutionV1").serviceAccount,
    "ACTIVE_WORKER_IDENTITY_INVALID",
  );
  assert(s.triggers.length === 1, "ACTIVE_TRIGGER_INVENTORY_INVALID");
  validateEventDestination(s.triggers[0], worker, worker.serviceConfig.service);
  const recover = s.functions.find((f) =>
      f.name.endsWith("/recoverDsaExecutionsV1"),
    ),
    job = s.schedules[0];
  assert(
    s.schedules.length === 1 &&
      job.schedule === "every 1 minutes" &&
      job.timeZone === "UTC" &&
      job.httpTarget?.httpMethod === "POST" &&
      job.attemptDeadline === "540s" &&
      job.name ===
        "projects/satsuniccode/locations/us-central1/jobs/firebase-schedule-recoverDsaExecutionsV1-us-central1" &&
      job.httpTarget?.oidcToken?.serviceAccountEmail ===
        recover.serviceConfig.serviceAccountEmail &&
      job.httpTarget.uri.replace(/\/$/, "") ===
        recover.serviceConfig.uri.replace(/\/$/, "") &&
      (!job.httpTarget.oidcToken.audience ||
        job.httpTarget.oidcToken.audience.replace(/\/$/, "") ===
          job.httpTarget.uri.replace(/\/$/, "")),
    "ACTIVE_SCHEDULER_IDENTITY_INVALID",
  );
  await ports.readPriorActiveJournal(r, s);
  assert(
    (await ports.currentHosting()) === r.previousHosting,
    "ACTIVE_HOSTING_DRIFT",
  );
  for (const [name, ruleset] of Object.entries(r.previousRules))
    assert(
      (await ports.ruleRelease(name)).rulesetName === ruleset,
      "ACTIVE_RULES_DRIFT",
    );
  const db = await ports.request(r.databaseUrl + "/.settings/rules.json", {
    binary: true,
  });
  assert(sha256(db) === r.databaseRulesSha256, "ACTIVE_DATABASE_RULES_DRIFT");
  await ports.verifyIndexes(candidate);
  const value = Object.freeze({
    schemaVersion: 1,
    kind: r.kind,
    recordHash: ACTIVE_RECORD_SHA256,
    snapshotDigest: r.snapshotDigest,
    priorRunId: r.priorRunId,
    priorRevision: r.priorRevision,
    payloadHash: m.payloadHash,
    activeFunctionCount: 76,
    invokerMappingHash: r.invokerMappingHash,
    recordExpiresAt: r.expiresAt,
  });
  handles.add(value);
  return value;
}
function pinned() {
  const bytes = readFileSync(
    new URL("../../config/bootstrap-active-recovery.json", import.meta.url),
  );
  assert(sha256(bytes) === ACTIVE_RECORD_SHA256, "ACTIVE_RECORD_HASH_MISMATCH");
  return JSON.parse(bytes);
}
export function validateActiveBinding(v, m, now = Date.now(), r = pinned()) {
  validateActiveRecord(r, m, now);
  assert(
    v?.schemaVersion === 1 &&
      v.kind === r.kind &&
      v.recordHash === ACTIVE_RECORD_SHA256 &&
      v.snapshotDigest === r.snapshotDigest &&
      v.priorRunId === r.priorRunId &&
      v.priorRevision === r.priorRevision &&
      v.payloadHash === m.payloadHash &&
      v.activeFunctionCount === 76 &&
      v.invokerMappingHash === r.invokerMappingHash &&
      v.recordExpiresAt === r.expiresAt,
    "ACTIVE_SIGNED_BINDING_INVALID",
  );
  return v;
}
