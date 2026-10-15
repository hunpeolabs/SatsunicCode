// Retained control-plane fixture: metadata only, no logs, user records or credentials.
// Passing local tests does not establish live provider readiness.
import test from "node:test";
import strict from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  loadRecoveryRecord,
  validateRecoveryRecord,
  validateFailedInventory,
  metadataDigest,
  validateRecoveryBinding,
  requireReconciledRecovery,
  boundedRecoveryList,
  validateSourceArchive,
} from "../../scripts/release/bootstrap-recovery.mjs";
import { validatePriorJournal } from "../../scripts/release/recovery-journal.mjs";
import { invokerPolicy } from "../../scripts/release/recovery-invokers.mjs";
import { expectedInvokerMapping } from "../../scripts/release/recovery-invoker-map.mjs";
const fixture = JSON.parse(
  readFileSync(
    new URL("./fixtures/failed-bootstrap-control-plane.json", import.meta.url),
  ),
);
const record = JSON.parse(
  readFileSync(
    new URL("../../config/bootstrap-recovery.json", import.meta.url),
  ),
);
const now = Date.parse("2026-10-15T15:00:00Z");
const clone = (x) => structuredClone(x);
const { manifest, environment } = fixture;
test("exact retained failed create inventory and source record validate", async () => {
  strict.deepEqual(await loadRecoveryRecord(process.cwd()), record);
  validateRecoveryRecord(record, manifest, now);
  validateFailedInventory(record, fixture.snapshot, manifest, environment);
});
test("observation timestamps do not change snapshot digest", () => {
  const s = clone(fixture.snapshot);
  s.observedAt = "later";
  strict.equal(metadataDigest(s), record.snapshotDigest);
});
for (const [name, change] of Object.entries({
  active: (s) => (s.functions[0].state = "ACTIVE"),
  extra: (s) => s.functions.push(clone(s.functions[0])),
  duplicate: (s) => (s.functions[1] = clone(s.functions[0])),
  missing: (s) => s.functions.pop(),
  busy: (s) => (s.operations[0].done = false),
  unknown: (s) => (s.functions[0].state = "UNKNOWN"),
  serving: (s) =>
    s.runServices.push({
      name:
        "projects/satsuniccode/locations/us-central1/services/" +
        manifest.functions[0].id.toLowerCase(),
    }),
  runBusy: (s) => s.runOperations.push({ name: "op", done: false }),
  eventBusy: (s) => s.eventOperations.push({ name: "op", done: false }),
  wrongBuilder: (s) => (s.functions[0].buildConfig.serviceAccount = "foreign"),
  missingProvenance: (s) => delete s.functions[0].buildConfig.sourceProvenance,
  secretVolume: (s) =>
    (s.operations[0].metadata.requestResource.serviceConfig.secretVolumes = [
      { mountPath: "/secret" },
    ]),
  foreignEnv: (s) =>
    (s.operations[0].metadata.requestResource.serviceConfig.environmentVariables.UNKNOWN =
      "true"),
  publicRuntime: (s) =>
    (s.operations[0].metadata.requestResource.serviceConfig.maxInstanceCount = 200),
  wrongBuild: (s) => (s.builds[0].status = "SUCCESS"),
  wrongArchive: (s) =>
    (s.functions[0].buildConfig.source.storageSource.generation = "1"),
  wrongTarget: (s) =>
    (s.builds[0].substitutions._GOOGLE_FUNCTION_TARGET = "foreign"),
}))
  test("reject " + name + " even with recomputed metadata digest", () => {
    const s = clone(fixture.snapshot),
      r = clone(record);
    change(s);
    r.snapshotDigest = metadataDigest(s);
    strict.throws(() => validateFailedInventory(r, s, manifest, environment));
  });
for (const key of [
  "payloadHash",
  "productionConfigHash",
  "productionSourceHash",
  "runnerSourceHash",
])
  test("reject candidate " + key + " drift", () => {
    const m = clone(manifest);
    m[key] = "0".repeat(64);
    strict.throws(() => validateRecoveryRecord(record, m, now));
  });
test("deny expired recovery and forged reconciliation handle", () => {
  strict.throws(() =>
    validateRecoveryRecord(record, manifest, Date.parse(record.expiresAt)),
  );
  strict.throws(() => requireReconciledRecovery({ ...record }));
});
test("signed continuation must match source-owned exact record", () => {
  const value = {
    schemaVersion: 1,
    kind: "reconciled-failed-create",
    recordHash:
      "51d41f1d9b0f732c1d4fadd0c33825cad66cdc6beec1a367295ef80760db28d0",
    snapshotDigest: record.snapshotDigest,
    priorRunId: record.priorRunId,
    priorRevision: record.priorRevision,
    payloadHash: record.payloadHash,
    failedFunctionCount: 76,
    invokerMappingHash: record.invokerMappingHash,
    recordExpiresAt: record.expiresAt,
  };
  validateRecoveryBinding(value, manifest, now, record);
  for (const key of [
    "snapshotDigest",
    "priorRunId",
    "invokerMappingHash",
    "recordExpiresAt",
  ])
    strict.throws(() =>
      validateRecoveryBinding(
        { ...value, [key]: "foreign" },
        manifest,
        now,
        record,
      ),
    );
});
test("all source endpoint declarations produce exact reviewed principals", () => {
  const mapping = expectedInvokerMapping(
    Object.fromEntries(
      Object.entries(record.declarations).map(([id, __endpoint]) => [
        id,
        { __endpoint },
      ]),
    ),
    manifest,
  );
  strict.equal(
    mapping.filter((r) => r.principals.includes("allUsers")).length,
    74,
  );
  strict.equal(
    mapping.filter((r) => r.principals[0].startsWith("serviceAccount:")).length,
    2,
  );
});
test("worker IAM preserves unrelated policy and adds only exact source identity", () => {
  const p = {
    etag: "cas",
    version: 3,
    bindings: [
      { role: "roles/viewer", members: ["user:existing@example.invalid"] },
    ],
  };
  const row = {
    kind: "eventTrigger",
    principals: ["serviceAccount:worker@example.invalid"],
  };
  const after = invokerPolicy(p, row);
  strict.deepEqual(after.bindings[0], p.bindings[0]);
  strict.deepEqual(after.bindings[1], {
    role: "roles/run.invoker",
    members: row.principals,
  });
  strict.equal(p.bindings.length, 1);
});
for (const b of [
  { role: "roles/run.invoker", members: ["allUsers"] },
  { role: "roles/run.invoker", members: ["allAuthenticatedUsers"] },
  {
    role: "roles/run.invoker",
    members: ["serviceAccount:foreign@example.invalid"],
  },
  {
    role: "roles/run.invoker",
    members: ["serviceAccount:worker@example.invalid"],
    condition: { expression: "true" },
  },
])
  test("deny unknown or conditional worker IAM " + JSON.stringify(b), () =>
    strict.throws(() =>
      invokerPolicy(
        { etag: "cas", bindings: [b] },
        {
          kind: "eventTrigger",
          principals: ["serviceAccount:worker@example.invalid"],
        },
      ),
    ),
  );
test("pagination consumes next page and rejects unbounded provider continuation", async () => {
  let calls = 0;
  strict.deepEqual(
    await boundedRecoveryList("https://example.invalid/list", "rows", {
      request: async (url) => {
        calls++;
        return url.includes("pageToken")
          ? { rows: [2] }
          : { rows: [1], nextPageToken: "next" };
      },
    }),
    [1, 2],
  );
  strict.equal(calls, 2);
  await strict.rejects(
    boundedRecoveryList("https://example.invalid/list", "rows", {
      request: async () => ({ rows: [], nextPageToken: "same" }),
    }),
    /PAGINATION_LIMIT/,
  );
});
test("archive parser rejects unexpected file before extracting payload", async () => {
  await strict.rejects(
    validateSourceArchive(Buffer.from("fixture"), manifest, async () => ({
      stdout: "../escape\n",
    })),
    /ARCHIVE_INVENTORY/,
  );
});
test("journal requires exact failed workflow, indexes stage and prior empty baseline", () => {
  const run = {
    id: record.priorRunId,
    head_sha: record.priorRevision,
    run_attempt: 1,
    status: "completed",
    conclusion: "failure",
    event: "workflow_dispatch",
    head_branch: "main",
    path: ".github/workflows/release.yml",
    repository: { id: 1403508327 },
  };
  const artifact = {
    id: record.journalArtifactId,
    name: `deployment-${record.priorRevision}-1`,
    workflow_run: { id: record.priorRunId, head_sha: record.priorRevision },
    digest: record.journalArtifactDigest,
    expired: false,
  };
  const journal = {
    project: "satsuniccode",
    revision: record.priorRevision,
    candidate: record.payloadHash,
    status: "PARTIAL_OR_FAILED",
    mode: "bootstrap",
    phase: "closed-bootstrap",
    preflight: {
      previousFunctions: [],
      previousHosting: record.previousHosting,
      previousRules: {
        firestore: record.previousRules["cloud.firestore"],
        storage:
          record.previousRules["firebase.storage/" + record.storageBucket],
      },
    },
    steps: [
      { component: "indexes", status: "VERIFIED" },
      { component: "functions", status: "UNKNOWN_OR_FAILED" },
    ],
  };
  validatePriorJournal(record, run, artifact, journal);
  strict.throws(() =>
    validatePriorJournal(
      record,
      { ...run, head_sha: "foreign" },
      artifact,
      journal,
    ),
  );
  strict.throws(() =>
    validatePriorJournal(
      record,
      run,
      { ...artifact, digest: "foreign" },
      journal,
    ),
  );
  journal.steps.push({ component: "hosting", status: "VERIFIED" });
  strict.throws(() => validatePriorJournal(record, run, artifact, journal));
});

test("reconciler performs bounded provider reads and mints an opaque handle only after archive verification", async (t) => {
  const { mkdtemp, mkdir, writeFile, rm } = await import("node:fs/promises");
  const os = await import("node:os");
  const path = await import("node:path");
  const { reconcileBootstrapRecovery } =
    await import("../../scripts/release/bootstrap-recovery.mjs");
  const { sha256, canonical } = await import("../../scripts/release/core.mjs");
  const root = await mkdtemp(path.join(os.tmpdir(), "reconcile-ports-"));
  t.after(() => rm(root, { recursive: true, force: true }));
  await mkdir(path.join(root, "runtime"));
  await writeFile(
    path.join(root, "runtime/backend.env"),
    Object.entries(environment)
      .map(([k, v]) => k + "=" + v)
      .join("\n"),
  );
  const m = clone(manifest);
  const data = Buffer.from("synthetic source fixture");
  m.files = [{ path: "functions/index.js", sha256: sha256(data) }];
  const r = clone(record);
  r.functionFilesDigest = sha256(canonical(m.files));
  const zip = Buffer.from("synthetic zip transport");
  for (const x of r.resources) x.archiveSha256 = sha256(zip);
  const calls = [];
  let badArchive = false;
  const ports = {
    discoverInvokerMapping: () =>
      expectedInvokerMapping(
        Object.fromEntries(
          Object.entries(record.declarations).map(([id, __endpoint]) => [
            id,
            { __endpoint },
          ]),
        ),
        m,
      ),
    currentHosting: async () => r.previousHosting,
    ruleRelease: async (k) => ({ rulesetName: r.previousRules[k] }),
    verifyIndexes: async () => calls.push("indexes"),
    readPriorJournal: async () => calls.push("journal"),
    execute: async (command, args) => ({
      stdout: args[0] === "-Z1" ? "index.js\n" : data,
    }),
    request: async (url) => {
      calls.push(url);
      if (url.includes("storage.googleapis.com"))
        return badArchive ? Buffer.from("wrong") : zip;
      if (url.includes("/.settings/rules.json"))
        return readFileSync(
          new URL("./fixtures/database-rules-recovery.raw", import.meta.url),
        );
      const pairs = [
        [
          "cloudfunctions.googleapis.com",
          "/functions",
          "functions",
          "functions",
        ],
        [
          "cloudfunctions.googleapis.com",
          "/operations",
          "operations",
          "operations",
        ],
        ["cloudbuild.googleapis.com", "", "builds", "builds"],
        ["run.googleapis.com", "/services", "services", "runServices"],
        ["run.googleapis.com", "/operations", "operations", "runOperations"],
        ["eventarc.googleapis.com", "/triggers", "triggers", "eventTriggers"],
        [
          "eventarc.googleapis.com",
          "/operations",
          "operations",
          "eventOperations",
        ],
        ["cloudscheduler.googleapis.com", "", "jobs", "schedulerJobs"],
      ];
      const match = pairs.find(
        ([host, suffix]) => url.includes(host) && url.includes(suffix),
      );
      strict.ok(match, url);
      return { [match[2]]: fixture.snapshot[match[3]] };
    },
  };
  const result = await reconcileBootstrapRecovery(m, root, root, ports, r, now);
  strict.equal(requireReconciledRecovery(result), result);
  strict.ok(calls.includes("journal"));
  strict.ok(calls.includes("indexes"));
  strict.ok(calls.some((x) => x.includes("generation=")));
  badArchive = true;
  await strict.rejects(
    reconcileBootstrapRecovery(m, root, root, ports, r, now),
    /PINNED_ARCHIVE/,
  );
});

test("recovery phase failures identify fixed endpoint classes without raw error disclosure", async () => {
  const { recoveryReadPhase } =
    await import("../../scripts/release/bootstrap-recovery.mjs");
  await strict.rejects(
    recoveryReadPhase("DATABASE_RULES", async () => {
      throw Error("PROVIDER_HTTP_401");
    }),
    { message: "RECOVERY_DATABASE_RULES_PROVIDER_HTTP_401" },
  );
  await strict.rejects(
    recoveryReadPhase("FUNCTIONS", async () => {
      throw Error("token=PRIVATE_BODY");
    }),
    { message: "RECOVERY_FUNCTIONS_READ_FAILED" },
  );
  await strict.rejects(
    recoveryReadPhase("token=PRIVATE_BODY", async () => {}),
    /PHASE_INVALID/,
  );
});
