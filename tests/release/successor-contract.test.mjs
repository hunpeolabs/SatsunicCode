import test from "node:test";
import assert from "node:assert/strict";
import { sha256 } from "../../scripts/release/core.mjs";
import { pairs } from "../../scripts/release/e2e-ci.mjs";
import {
  validateSuccessorReference,
  requiredSuccessorJobs,
  validateSuccessorProducer,
  validateSuccessorArtifacts,
  verifySuccessorArchive,
  publicDiscoveryPartition,
  verifyPublicDiscoveryPartition,
} from "../../scripts/release/successor-contract.mjs";

const H = "a".repeat(64),
  S = "b".repeat(40);
const now = Date.parse("2026-10-17T12:00:00Z");
function fixture() {
  const reference = {
    runId: 101,
    runAttempt: 2,
    revision: S,
    payloadHash: H,
    candidate: { id: 201, digest: H },
    aggregate: { id: 202, digest: H },
  };
  const repository = {
    full_name: "phamhungptithcm/SatsunicCode",
    id: 1403508327,
  };
  const run = {
    id: 101,
    run_attempt: 2,
    status: "completed",
    conclusion: "success",
    event: "push",
    head_branch: "main",
    head_sha: S,
    path: ".github/workflows/release.yml",
    repository,
    head_repository: { ...repository },
    run_started_at: "2026-10-17T10:00:00Z",
    updated_at: "2026-10-17T11:00:00Z",
  };
  const jobs = requiredSuccessorJobs().map((name, i) => ({
    id: i + 1,
    name,
    run_id: 101,
    run_attempt: 2,
    head_sha: S,
    status: "completed",
    conclusion: "success",
  }));
  const artifacts = ["candidate", "aggregate"].map((kind) => ({
    id: reference[kind].id,
    name:
      kind === "candidate" ? `candidate-${S}-2` : `e2e-aggregate-${S}-101-2`,
    digest: `sha256:${H}`,
    expired: false,
    created_at: "2026-10-17T10:30:00Z",
    expires_at: "2026-10-18T12:00:00Z",
    workflow_run: {
      id: 101,
      head_sha: S,
      head_branch: "main",
      repository_id: 1403508327,
      head_repository_id: 1403508327,
    },
  }));
  return { reference, run, jobs, artifacts };
}
const producer = (f) =>
  validateSuccessorProducer(f.reference, f.run, f.jobs, now);
const artifacts = (f) =>
  validateSuccessorArtifacts(f.reference, f.run, f.artifacts, now);
test("successful main producer yields explicit producer context, not admission", () => {
  const f = fixture(),
    saved = structuredClone(f),
    result = producer(f);
  assert.equal(result.status, "PRODUCER_METADATA_VALIDATED_ONLY");
  assert.equal(result.context.runId, "101");
  assert.equal(result.context.runAttempt, "2");
  assert.equal(result.context.sha, S);
  assert.equal(
    f.jobs.filter((j) => j.name.startsWith("E2E ")).length,
    pairs().length,
  );
  assert.equal(f.jobs.length, pairs().length + 4);
  assert.deepEqual(f, saved);
  f.jobs.reverse();
  assert.deepEqual(producer(f), result);
  f.run.event = "workflow_dispatch";
  assert.deepEqual(producer(f), result);
});
for (const [label, change] of Object.entries({
  "diagnostic branch": (f) => (f.run.head_branch = "hunpeolabs/diagnostic"),
  "pull request": (f) => (f.run.event = "pull_request"),
  "workflow substitution": (f) =>
    (f.run.path = ".github/workflows/diagnostic.yml"),
  fork: (f) => f.run.head_repository.id++,
  "repository rename": (f) =>
    (f.run.repository.full_name = "other/SatsunicCode"),
  "repository replacement": (f) => f.run.repository.id++,
  "wrong source": (f) => (f.run.head_sha = "c".repeat(40)),
  "wrong run": (f) => f.run.id++,
  "wrong attempt": (f) => f.run.run_attempt++,
  running: (f) => (f.run.status = "in_progress"),
  "failed run": (f) => (f.run.conclusion = "failure"),
  "future run": (f) => (f.run.updated_at = "2027-10-17T12:00:00Z"),
  "reversed time": (f) => (f.run.updated_at = "2026-10-17T09:00:00Z"),
  "invalid time": (f) => (f.run.run_started_at = "yesterday"),
  "normalized invalid calendar date": (f) =>
    (f.run.run_started_at = "2026-02-30T10:00:00Z"),
  "missing jobs": (f) => (f.jobs = []),
  "partial matrix": (f) => f.jobs.splice(2, 1),
  "extra matrix": (f) =>
    f.jobs.push({ ...f.jobs[2], id: 999, name: "E2E extra / chromium" }),
  "duplicate job": (f) => f.jobs.push({ ...f.jobs[0], id: 999 }),
  "duplicate job ID": (f) => (f.jobs[1].id = f.jobs[0].id),
  "wrong job attempt": (f) => (f.jobs[0].run_attempt = 1),
  "wrong job run": (f) => f.jobs[0].run_id++,
  "wrong job source": (f) => (f.jobs[0].head_sha = "c".repeat(40)),
  "running job": (f) => (f.jobs[0].status = "in_progress"),
  "deferred aggregate": (f) =>
    (f.jobs.find(
      (j) => j.name === "Required complete E2E evidence",
    ).conclusion = "skipped"),
  "failed candidate": (f) => (f.jobs.at(-1).conclusion = "failure"),
  "skipped test job": (f) => (f.jobs[2].conclusion = "skipped"),
}))
  test(`reject producer ${label}`, () => {
    const f = fixture();
    change(f);
    assert.throws(() => producer(f), /SUCCESSOR_/);
  });

for (const [label, change] of Object.entries({
  "unsafe integer": (r) => (r.runId = Number.MAX_SAFE_INTEGER + 1),
  "zero attempt": (r) => (r.runAttempt = 0),
  "coerced ID": (r) => (r.runId = "101"),
  "success flag": (r) => (r.success = true),
  "invalid source": (r) => (r.revision = "main"),
  "invalid payload": (r) => (r.payloadHash = ""),
  "same artifact": (r) => (r.aggregate.id = r.candidate.id),
  "missing artifact": (r) => delete r.candidate,
  "digest prefix": (r) => (r.candidate.digest = `sha256:${H}`),
}))
  test(`reject reference ${label}`, () => {
    const { reference } = fixture();
    change(reference);
    assert.throws(() => validateSuccessorReference(reference), /SUCCESSOR_/);
  });

test("artifact metadata binds exact attempt names, source, repository, time and digest", () => {
  const f = fixture(),
    saved = structuredClone(f);
  assert.equal(artifacts(f).candidate.id, 201);
  assert.deepEqual(f, saved);
  f.artifacts.reverse();
  assert.equal(artifacts(f).aggregate.id, 202);
});
for (const [label, change] of Object.entries({
  missing: (f) => f.artifacts.pop(),
  duplicate: (f) => (f.artifacts[1] = f.artifacts[0]),
  "substituted ID": (f) => (f.artifacts[0].id = 999),
  "old attempt name": (f) => (f.artifacts[0].name = `candidate-${S}-1`),
  "old producer attempt": (f) => (f.run.run_attempt = 1),
  "digest mismatch": (f) =>
    (f.artifacts[0].digest = `sha256:${"c".repeat(64)}`),
  "expired flag": (f) => (f.artifacts[0].expired = true),
  "expiry boundary": (f) =>
    (f.artifacts[0].expires_at = "2026-10-17T12:00:00Z"),
  "invalid expiry": (f) => (f.artifacts[0].expires_at = "never"),
  "previous attempt time": (f) =>
    (f.artifacts[0].created_at = "2026-10-17T09:59:59Z"),
  "post completion time": (f) =>
    (f.artifacts[0].created_at = "2026-10-17T11:00:01Z"),
  "wrong run": (f) => f.artifacts[0].workflow_run.id++,
  "wrong branch": (f) =>
    (f.artifacts[0].workflow_run.head_branch = "diagnostic"),
  "wrong source": (f) =>
    (f.artifacts[0].workflow_run.head_sha = "c".repeat(40)),
  "wrong repository": (f) => f.artifacts[0].workflow_run.repository_id++,
  "wrong head repository": (f) =>
    f.artifacts[0].workflow_run.head_repository_id++,
}))
  test(`reject artifact ${label}`, () => {
    const f = fixture();
    change(f);
    assert.throws(() => artifacts(f), /SUCCESSOR_/);
  });

test("archive digest checks bytes only, never treats ZIP hash as extracted-bundle validation", () => {
  const b = Buffer.from("synthetic archive bytes");
  assert.equal(
    verifySuccessorArchive(b, sha256(b)).status,
    "ARCHIVE_DIGEST_VALIDATED_ONLY",
  );
  assert.throws(() =>
    verifySuccessorArchive(Buffer.from("tampered"), sha256(b)),
  );
  assert.throws(() =>
    verifySuccessorArchive(Buffer.alloc(0), sha256(Buffer.alloc(0))),
  );
  assert.throws(() => verifySuccessorArchive(b.toString(), sha256(b)));
});
test("clock is explicit, never ambient", () => {
  const f = fixture();
  assert.throws(() => validateSuccessorProducer(f.reference, f.run, f.jobs));
  assert.throws(() =>
    validateSuccessorArtifacts(f.reference, f.run, f.artifacts, NaN),
  );
});

const dsa = [
  "getPublishedDsaV1",
  "getDsaExecutionCapabilitiesV1",
  "createDsaRunV1",
  "createDsaSubmissionV1",
  "getDsaExecutionJobV1",
  "cancelDsaExecutionV1",
  "dispatchDsaExecutionV1",
  "recoverDsaExecutionsV1",
];
const view = (id, n = id) => ({
  id,
  region: "us-central1",
  sourceHash: sha256(n),
  configHash: H,
});
function partitionFixture() {
  const baseline = [
    view("publicDiscovery"),
    ...dsa.map((id) => view(id)),
    ...Array.from({ length: 67 }, (_, i) => view(`existing${i}`)),
  ];
  const candidate = [
    ...baseline.map((v) => ({ ...v, sourceHash: sha256(`new-${v.id}`) })),
    ...Array.from({ length: 38 }, (_, i) => view(`unqualified${i}`)),
  ];
  const targets = ["publicDiscovery"];
  return { baseline, candidate, targets };
}
const partition = (f) =>
  publicDiscoveryPartition(f.baseline, f.candidate, f.targets);
test("76 mixed archives plus 114 candidate exports still selects only publicDiscovery", () => {
  const f = partitionFixture(),
    saved = structuredClone(f),
    p = partition(f);
  assert.equal(f.baseline.length, 76);
  assert.equal(f.candidate.length, 114);
  assert.equal(p.expected.length, 76);
  assert.equal(p.excludedCandidateTargets.length, 113);
  assert.deepEqual(p.targets, ["publicDiscovery"]);
  assert.deepEqual(f, saved);
  for (const id of dsa)
    assert.deepEqual(
      p.expected.find((v) => v.id === id),
      f.baseline.find((v) => v.id === id),
    );
  const actual = [...p.expected].reverse();
  assert.equal(
    verifyPublicDiscoveryPartition(f.baseline, f.candidate, f.targets, actual)
      .status,
    "FUNCTION_PARTITION_MATCHED_ONLY",
  );
  f.baseline.reverse();
  f.candidate.reverse();
  assert.deepEqual(partition(f), p);
});
for (const [label, change] of Object.entries({
  "blanket functions": (f) => (f.targets = ["functions"]),
  "new export": (f) => (f.targets = ["publicDiscovery", "unqualified0"]),
  DSA: (f) => (f.targets = ["publicDiscovery", "createDsaRunV1"]),
  "target duplication": (f) => f.targets.push("publicDiscovery"),
  "empty targets": (f) => (f.targets = []),
  "new discovery": (f) => f.baseline.shift(),
  "missing DSA baseline": (f) => f.baseline.splice(1, 1),
  "deleted discovery": (f) => f.candidate.shift(),
  "changed runtime identity or config": (f) =>
    (f.candidate[0].configHash = "c".repeat(64)),
  "duplicate baseline": (f) => f.baseline.push(f.baseline[0]),
  "duplicate candidate": (f) => f.candidate.push(f.candidate[0]),
  "invalid source hash": (f) => (f.baseline[0].sourceHash = ""),
  "unknown field": (f) => (f.baseline[0].trusted = true),
  "wrong region": (f) => (f.baseline[0].region = "us-east1"),
  "target injection": (f) => (f.baseline[0].id = "publicDiscovery,functions"),
}))
  test(`reject partition ${label}`, () => {
    const f = partitionFixture();
    change(f);
    assert.throws(() => partition(f), /SUCCESSOR_/);
  });
for (const [label, change] of Object.entries({
  "all functions redeployed from new archive": (f, a) =>
    a.forEach(
      (v) => (v.sourceHash = f.candidate.find((c) => c.id === v.id).sourceHash),
    ),
  "DSA source drift": (_f, a) =>
    (a.find((v) => v.id === "createDsaRunV1").sourceHash = "c".repeat(64)),
  "unchanged configuration drift": (_f, a) =>
    (a.find((v) => v.id === "existing0").configHash = "c".repeat(64)),
  "missing target": (_f, a) => a.pop(),
  "unlisted deployment": (_f, a) => a.push(view("unqualified0")),
  "old discovery source": (f, a) =>
    (a.find((v) => v.id === "publicDiscovery").sourceHash =
      f.baseline[0].sourceHash),
}))
  test(`reject readback ${label}`, () => {
    const f = partitionFixture(),
      actual = partition(f).expected;
    change(f, actual);
    assert.throws(
      () =>
        verifyPublicDiscoveryPartition(
          f.baseline,
          f.candidate,
          f.targets,
          actual,
        ),
      /SUCCESSOR_FUNCTION_PARTITION_DRIFT/,
    );
  });
