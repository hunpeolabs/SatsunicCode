// Control-plane metadata doubles; no cloud credentials, qualification, or provider writes.
import test from "node:test";
import strict from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  activeRows,
  activeSnapshotDigest,
  validateActiveInventory,
  validateActiveRecord,
  validateActiveBinding,
  requireActiveRecovery,
} from "../../scripts/release/active-recovery.mjs";
import { validateActiveJournal } from "../../scripts/release/active-journal.mjs";
import { validateEventDestination } from "../../scripts/release/event-destination.mjs";
import { sha256, canonical } from "../../scripts/release/core.mjs";
import { runtimeContractFor } from "../../scripts/release/runtime.mjs";
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const record = read("../../config/bootstrap-active-recovery.json"),
  fixture = read("./fixtures/failed-bootstrap-control-plane.json"),
  old = read("../../config/bootstrap-recovery.json");
const now = Date.parse("2026-10-15T17:00:00Z");
function inventory() {
  const functions = fixture.snapshot.functions.map((f, i) => {
    f = structuredClone(f);
    const id = f.name.split("/").at(-1),
      service =
        "projects/satsuniccode/locations/us-central1/services/" +
        id.toLowerCase();
    return {
      ...f,
      state: "ACTIVE",
      serviceConfig: {
        service,
        revision: service + "/revisions/r1",
        serviceAccountEmail: runtimeContractFor(id).serviceAccount,
      },
    };
  });
  const services = functions.map((f) => ({
    function: f.name,
    policy: { etag: "cas", bindings: [] },
    service: {
      name: f.serviceConfig.service,
      uid: f.name,
      latestReadyRevision: f.serviceConfig.revision,
      template: { serviceAccount: f.serviceConfig.serviceAccountEmail },
      generation: "1",
      observedGeneration: "1",
      terminalCondition: { state: "CONDITION_SUCCEEDED" },
    },
  }));
  const s = {
    functions,
    services,
    runNames: services.map((x) => x.service.name),
    functionOperations: functions.map((f, i) => ({
      name: "operations/" + i,
      done: true,
      metadata: { verb: "update", target: f.name },
    })),
    runOperations: [],
    eventOperations: [],
    builds: structuredClone(fixture.snapshot.builds).map((b) => ({
      ...b,
      status: "SUCCESS",
    })),
    triggers: [],
    schedules: [],
  };
  const r = {
    ...record,
    resources: activeRows(s),
    snapshotDigest: activeSnapshotDigest(s),
  };
  return { s, r };
}
test("pinned active record matches unchanged payload and expires closed", () => {
  validateActiveRecord(record, fixture.manifest, now);
  strict.throws(
    () =>
      validateActiveRecord(
        record,
        fixture.manifest,
        Date.parse(record.expiresAt),
      ),
    /FRESH/,
  );
  strict.throws(
    () =>
      validateActiveRecord(
        { ...record, supersedesFailedRecordSha256: "x" },
        fixture.manifest,
        now,
      ),
    /SUPERSESSION/,
  );
  strict.throws(() => requireActiveRecovery({ ...record }), /HANDLE/);
});
test("active inventory exact stable snapshot passes; volatile scheduler fields excluded", () => {
  const { s, r } = inventory();
  validateActiveInventory(r, s, fixture.manifest);
  s.schedules = [{ name: "job", schedule: "* * * * *", timeZone: "UTC" }];
  const digest = activeSnapshotDigest(s);
  Object.assign(s.schedules[0], {
    scheduleTime: "later",
    lastAttemptTime: "later",
    status: { code: 7 },
  });
  strict.equal(activeSnapshotDigest(s), digest);
});
for (const [name, mutate] of [
  ["missing function", (s) => s.functions.pop()],
  ["state", (s) => (s.functions[0].state = "FAILED")],
  ["uid", (s) => (s.services[0].service.uid = "foreign")],
  ["iam disabled", (s) => (s.services[0].service.invokerIamDisabled = true)],
  ["etag", (s) => (s.services[0].policy.etag = "changed")],
  ["revision", (s) => (s.services[0].service.latestReadyRevision = "foreign")],
  ["busy", (s) => (s.functionOperations[0].done = false)],
  ["extra Run", (s) => s.runNames.push("foreign")],
  ["build", (s) => (s.builds[0].status = "WORKING")],
])
  test("active drift denied: " + name, () => {
    const { s, r } = inventory();
    mutate(s);
    strict.throws(() => validateActiveInventory(r, s, fixture.manifest));
  });
function event() {
  const name =
      "projects/satsuniccode/locations/us-central1/functions/dispatchDsaExecutionV1",
    trigger =
      "projects/satsuniccode/locations/asia-southeast1/triggers/dispatch";
  const sa = runtimeContractFor("dispatchDsaExecutionV1").serviceAccount;
  return {
    f: {
      name,
      eventTrigger: { trigger, serviceAccountEmail: sa },
      serviceConfig: { serviceAccountEmail: sa },
    },
    t: {
      name: trigger,
      serviceAccount: sa,
      destination: { cloudFunction: name },
    },
    service:
      "projects/satsuniccode/locations/us-central1/services/dispatchdsaexecutionv1",
  };
}
test("actual Eventarc CloudFunction and strict CloudRun union supported", () => {
  const { t, f, service } = event();
  validateEventDestination(t, f, service);
  t.destination = {
    cloudRun: { service: "dispatchdsaexecutionv1", region: "us-central1" },
  };
  validateEventDestination(t, f, service);
});
for (const [name, mutate] of [
  ["mixed null", (t) => (t.destination.cloudRun = null)],
  ["wrong function", (t) => (t.destination.cloudFunction += "other")],
  ["foreign SA", (t) => (t.serviceAccount = "foreign")],
  [
    "path",
    (t) =>
      (t.destination = {
        cloudRun: {
          service: "dispatchdsaexecutionv1",
          region: "us-central1",
          path: "/foreign",
        },
      }),
  ],
  [
    "unknown union",
    (t) =>
      (t.destination = { httpEndpoint: { uri: "https://example.invalid" } }),
  ],
])
  test("event target denied: " + name, () => {
    const { t, f, service } = event();
    mutate(t);
    strict.throws(() => validateEventDestination(t, f, service));
  });
function journal() {
  const services = record.verifiedInvokers.map((v, i) => ({
    function: "projects/satsuniccode/locations/us-central1/functions/" + v.id,
    service: { name: v.service, uid: v.uid },
    policy: { etag: "test" + i, bindings: [] },
  }));
  const receipts = record.verifiedInvokers.map((v, i) => ({
    ...v,
    policyDigest: sha256(canonical(services[i].policy)),
  }));
  const r = { ...record, verifiedInvokers: receipts };
  const run = {
      id: r.priorRunId,
      head_sha: r.priorRevision,
      run_attempt: 1,
      status: "completed",
      conclusion: "failure",
      event: "workflow_dispatch",
      head_branch: "main",
      path: ".github/workflows/release.yml",
      repository: { id: 1403508327 },
    },
    artifact = {
      id: r.journalArtifactId,
      name: `deployment-${r.priorRevision}-1`,
      workflow_run: { id: r.priorRunId, head_sha: r.priorRevision },
      digest: r.journalArtifactDigest,
      expired: false,
    };
  const files = Object.fromEntries(
    [
      "admission.json",
      "admission.json.signature.json",
      "assessment.json",
      "assessment.json.signature.json",
      "runtime-bindings.json.signature.json",
    ].map((n) => [n, {}]),
  );
  files["assessment-subject.json"] = { revision: r.priorRevision };
  files["runtime-bindings.json"] = {
    payloadHash: r.payloadHash,
    bootstrapContinuation: {},
  };
  files["journal.json"] = {
    project: r.project,
    revision: r.priorRevision,
    candidate: r.payloadHash,
    status: "PARTIAL_OR_FAILED",
    mode: "bootstrap",
    phase: "closed-bootstrap",
    preflight: {
      previousFunctions: Array(76).fill({}),
      previousHosting: r.previousHosting,
      previousRules: {
        firestore: r.previousRules["cloud.firestore"],
        storage: r.previousRules[`firebase.storage/${r.storageBucket}`],
      },
    },
    steps: [
      { component: "indexes", status: "VERIFIED" },
      {
        component: "functions",
        status: "UNKNOWN_OR_FAILED",
        code: "RECOVERY_EVENT_TARGET_INVALID",
      },
    ],
  };
  for (const v of receipts) {
    files[`recovery-invoker-${v.id}.verified.json`] = {
      service: v.service,
      uid: v.uid,
      policyDigest: v.policyDigest,
    };
    files[`recovery-invoker-${v.id}.intent.json`] = {
      service: v.service,
      uid: v.uid,
      etag: "cas",
      desiredDigest: "a".repeat(64),
    };
  }
  return { r, s: { services }, run, artifact, files };
}
test("21 paired prior receipts bind exact current service UID and policy digest", () => {
  const x = journal();
  validateActiveJournal(x.r, x.s, x.run, x.artifact, x.files);
});
for (const [name, mutate] of [
  [
    "missing intent",
    (x) =>
      delete x.files[
        Object.keys(x.files).find((n) => n.endsWith(".intent.json"))
      ],
  ],
  ["unknown write", (x) => (x.files["recovery-invoker-x.unknown.json"] = {})],
  ["uid drift", (x) => (x.s.services[0].service.uid = "other")],
  ["policy drift", (x) => (x.s.services[0].policy.etag = "other")],
  ["run drift", (x) => (x.run.head_sha = "other")],
  ["artifact digest", (x) => (x.artifact.digest = "other")],
  ["stage drift", (x) => (x.files["journal.json"].steps[1].code = "other")],
])
  test("prior lineage denial: " + name, () => {
    const x = journal();
    mutate(x);
    strict.throws(() =>
      validateActiveJournal(x.r, x.s, x.run, x.artifact, x.files),
    );
  });

test("CF embedded event filters are order independent while content and duplicates remain bound", () => {
  const s = read("./fixtures/active-bootstrap-control-plane.json"),
    r = {
      ...record,
      resources: activeRows(s),
      snapshotDigest: activeSnapshotDigest(s),
    };
  const worker = s.functions.find((f) =>
    f.name.endsWith("/dispatchDsaExecutionV1"),
  );
  worker.eventTrigger.eventFilters.reverse();
  validateActiveInventory(r, s, fixture.manifest);
  worker.eventTrigger.eventFilters[0].value += "-foreign";
  strict.throws(
    () => validateActiveInventory(r, s, fixture.manifest),
    /SNAPSHOT_DRIFT/,
  );
  worker.eventTrigger.eventFilters[0].value =
    worker.eventTrigger.eventFilters[0].value.replace(/-foreign$/, "");
  worker.eventTrigger.eventFilters.push({
    ...worker.eventTrigger.eventFilters[0],
  });
  strict.throws(
    () => validateActiveInventory(r, s, fixture.manifest),
    /SNAPSHOT_DRIFT/,
  );
});

test("normalization does not mutate metadata; attribute/operator/add/remove changes deny", () => {
  const s = read("./fixtures/active-bootstrap-control-plane.json"),
    before = structuredClone(s);
  const r = {
    ...record,
    resources: activeRows(s),
    snapshotDigest: activeSnapshotDigest(s),
  };
  strict.deepEqual(s, before);
  const worker = s.functions.find((f) =>
    f.name.endsWith("/dispatchDsaExecutionV1"),
  );
  const original = structuredClone(worker.eventTrigger.eventFilters);
  for (const change of [
    (filters) => (filters[0].attribute += "-foreign"),
    (filters) => (filters[0].operator = "foreign"),
    (filters) => filters.push({ attribute: "foreign", value: "foreign" }),
    (filters) => filters.pop(),
  ]) {
    worker.eventTrigger.eventFilters = structuredClone(original);
    change(worker.eventTrigger.eventFilters);
    strict.throws(
      () => validateActiveInventory(r, s, fixture.manifest),
      /SNAPSHOT_DRIFT/,
    );
  }
});
