// Pure preliminary checks, never a deployment admission or acceptance receipt.
// Callers must acquire authenticated metadata, safely extract and revalidate the
// full E2E/candidate bundles, and bind a fresh signed intent before mutation.
import { assert, canonical, sha256 } from "./core.mjs";
import { pairs } from "./e2e-ci.mjs";

const REPOSITORY = "phamhungptithcm/SatsunicCode";
const REPOSITORY_ID = 1403508327;
const WORKFLOW = ".github/workflows/release.yml";
const PRESERVED_DSA = [
  "getPublishedDsaV1",
  "getDsaExecutionCapabilitiesV1",
  "createDsaRunV1",
  "createDsaSubmissionV1",
  "getDsaExecutionJobV1",
  "cancelDsaExecutionV1",
  "dispatchDsaExecutionV1",
  "recoverDsaExecutionsV1",
];
const hash = (v) => typeof v === "string" && /^[a-f0-9]{64}$/.test(v);
const positive = (v) => Number.isSafeInteger(v) && v > 0;
const exact = (a, b) => canonical(a) === canonical(b);
function keys(value, expected, code) {
  assert(
    value !== null &&
      typeof value === "object" &&
      !Array.isArray(value) &&
      exact(Object.keys(value).sort(), [...expected].sort()),
    code,
  );
}
function instant(value) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(value)
  )
    return NaN;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) &&
    new Date(parsed).toISOString() === value.replace(/(?<!\.\d{3})Z$/, ".000Z")
    ? parsed
    : NaN;
}

export function validateSuccessorReference(reference) {
  keys(
    reference,
    [
      "runId",
      "runAttempt",
      "revision",
      "payloadHash",
      "candidate",
      "aggregate",
    ],
    "SUCCESSOR_REFERENCE_INVALID",
  );
  assert(
    positive(reference.runId) &&
      positive(reference.runAttempt) &&
      typeof reference.revision === "string" &&
      /^[a-f0-9]{40}$/.test(reference.revision) &&
      hash(reference.payloadHash),
    "SUCCESSOR_REFERENCE_INVALID",
  );
  for (const kind of ["candidate", "aggregate"]) {
    keys(
      reference[kind],
      ["id", "digest"],
      "SUCCESSOR_ARTIFACT_REFERENCE_INVALID",
    );
    assert(
      positive(reference[kind].id) && hash(reference[kind].digest),
      "SUCCESSOR_ARTIFACT_REFERENCE_INVALID",
    );
  }
  assert(
    reference.candidate.id !== reference.aggregate.id,
    "SUCCESSOR_DUPLICATE_ARTIFACT",
  );
  return structuredClone(reference);
}

export function requiredSuccessorJobs() {
  return [
    "Validate release lifecycle policy",
    "Required quality checks",
    ...pairs().map(({ lane, browser }) => `E2E ${lane} / ${browser}`),
    "Required complete E2E evidence",
    "Build immutable production candidate",
  ];
}

export function validateSuccessorProducer(reference, run, jobs, now) {
  validateSuccessorReference(reference);
  assert(Number.isSafeInteger(now) && now > 0, "SUCCESSOR_CLOCK_REQUIRED");
  const repository = (v) =>
    v?.full_name === REPOSITORY && v.id === REPOSITORY_ID;
  assert(
    run?.id === reference.runId &&
      run.run_attempt === reference.runAttempt &&
      run.status === "completed" &&
      run.conclusion === "success" &&
      ["push", "workflow_dispatch"].includes(run.event) &&
      run.head_branch === "main" &&
      run.head_sha === reference.revision &&
      run.path === WORKFLOW &&
      repository(run.repository) &&
      repository(run.head_repository),
    "SUCCESSOR_UNTRUSTED_PRODUCER",
  );
  const started = instant(run.run_started_at),
    ended = instant(run.updated_at);
  assert(
    started > 0 && ended >= started && ended <= now,
    "SUCCESSOR_PRODUCER_TIME_INVALID",
  );
  assert(Array.isArray(jobs) && jobs.length <= 100, "SUCCESSOR_JOBS_INVALID");
  const ids = new Set(),
    names = new Set();
  for (const job of jobs) {
    assert(
      job &&
        positive(job.id) &&
        !ids.has(job.id) &&
        typeof job.name === "string" &&
        !names.has(job.name) &&
        job.run_id === reference.runId &&
        job.run_attempt === reference.runAttempt &&
        job.head_sha === reference.revision &&
        job.status === "completed",
      "SUCCESSOR_JOB_BINDING_INVALID",
    );
    ids.add(job.id);
    names.add(job.name);
  }
  const required = requiredSuccessorJobs();
  assert(
    exact(
      jobs
        .filter((j) => j.name.startsWith("E2E "))
        .map((j) => j.name)
        .sort(),
      required.filter((n) => n.startsWith("E2E ")).sort(),
    ),
    "SUCCESSOR_EXACT_MATRIX_JOBS_REQUIRED",
  );
  for (const name of required)
    assert(
      jobs.find((j) => j.name === name)?.conclusion === "success",
      "SUCCESSOR_REQUIRED_JOB_FAILED",
    );
  // API order is scheduling order. Bundle pair order is separately checked by
  // the existing aggregator; job names alone never attest retry/skip-free tests.
  return {
    status: "PRODUCER_METADATA_VALIDATED_ONLY",
    context: {
      repository: REPOSITORY,
      workflow: WORKFLOW,
      sha: reference.revision,
      headSha: reference.revision,
      runId: String(reference.runId),
      runAttempt: String(reference.runAttempt),
    },
  };
}

export function validateSuccessorArtifacts(reference, run, artifacts, now) {
  validateSuccessorReference(reference);
  assert(Number.isSafeInteger(now) && now > 0, "SUCCESSOR_CLOCK_REQUIRED");
  assert(
    run?.id === reference.runId &&
      run.run_attempt === reference.runAttempt &&
      run.head_sha === reference.revision,
    "SUCCESSOR_ARTIFACT_RUN_MISMATCH",
  );
  const started = instant(run.run_started_at),
    ended = instant(run.updated_at);
  assert(
    started > 0 && ended >= started && ended <= now,
    "SUCCESSOR_PRODUCER_TIME_INVALID",
  );
  assert(
    Array.isArray(artifacts) && artifacts.length === 2,
    "SUCCESSOR_TWO_ARTIFACTS_REQUIRED",
  );
  const names = {
    candidate: `candidate-${reference.revision}-${reference.runAttempt}`,
    aggregate: `e2e-aggregate-${reference.revision}-${reference.runId}-${reference.runAttempt}`,
  };
  const result = {};
  for (const kind of ["candidate", "aggregate"]) {
    const matching = artifacts.filter((a) => a?.id === reference[kind].id);
    assert(matching.length === 1, "SUCCESSOR_ARTIFACT_NOT_UNIQUE");
    const a = matching[0],
      created = instant(a.created_at);
    assert(
      a.name === names[kind] &&
        a.expired === false &&
        instant(a.expires_at) > now &&
        created >= started &&
        created <= ended &&
        a.digest === `sha256:${reference[kind].digest}` &&
        a.workflow_run?.id === reference.runId &&
        a.workflow_run.head_sha === reference.revision &&
        a.workflow_run.head_branch === "main" &&
        a.workflow_run.repository_id === REPOSITORY_ID &&
        a.workflow_run.head_repository_id === REPOSITORY_ID,
      "SUCCESSOR_ARTIFACT_BINDING_INVALID",
    );
    result[kind] = { id: a.id, digest: reference[kind].digest, name: a.name };
  }
  return result;
}

export function verifySuccessorArchive(bytes, expectedDigest) {
  assert(
    Buffer.isBuffer(bytes) &&
      bytes.length > 0 &&
      hash(expectedDigest) &&
      sha256(bytes) === expectedDigest,
    "SUCCESSOR_ARCHIVE_DIGEST_MISMATCH",
  );
  return { status: "ARCHIVE_DIGEST_VALIDATED_ONLY", sha256: expectedDigest };
}

// Normalized per-target views must be built from complete fresh provider
// snapshots / sealed candidate endpoint metadata by the future I/O adapter.
// configHash seals runtime, identity, IAM, env, secrets, resources and triggers.
// sourceHash seals the target's own archive/member manifest, never a shared
// hash asserted for all live functions. These hashes are not self-authenticating.
function inventory(rows) {
  assert(
    Array.isArray(rows) && rows.length > 0 && rows.length <= 1000,
    "SUCCESSOR_FUNCTION_INVENTORY_INVALID",
  );
  const result = new Map();
  for (const row of rows) {
    keys(
      row,
      ["id", "region", "sourceHash", "configHash"],
      "SUCCESSOR_FUNCTION_VIEW_INVALID",
    );
    assert(
      typeof row.id === "string" &&
        /^[A-Za-z][A-Za-z0-9_]{0,62}$/.test(row.id) &&
        row.region === "us-central1" &&
        hash(row.sourceHash) &&
        hash(row.configHash) &&
        !result.has(row.id),
      "SUCCESSOR_FUNCTION_VIEW_INVALID",
    );
    result.set(row.id, structuredClone(row));
  }
  return result;
}
const sortedViews = (map) =>
  [...map.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export function publicDiscoveryPartition(baseline, candidate, targets) {
  assert(exact(targets, ["publicDiscovery"]), "SUCCESSOR_TARGET_SCOPE_DENIED");
  const before = inventory(baseline),
    proposed = inventory(candidate);
  assert(
    before.has("publicDiscovery") && proposed.has("publicDiscovery"),
    "SUCCESSOR_EXISTING_DISCOVERY_REQUIRED",
  );
  assert(
    PRESERVED_DSA.every((id) => before.has(id)),
    "SUCCESSOR_DSA_BASELINE_INCOMPLETE",
  );
  const next = proposed.get("publicDiscovery");
  assert(
    next.configHash === before.get("publicDiscovery").configHash,
    "SUCCESSOR_DISCOVERY_CONFIG_CHANGE_DENIED",
  );
  const expected = new Map(before);
  expected.set("publicDiscovery", next);
  return {
    schemaVersion: 1,
    status: "TARGET_PARTITION_VALIDATED_ONLY",
    scope: "public-discovery-source-only-v1",
    targets: ["publicDiscovery"],
    baselineDigest: sha256(canonical(sortedViews(before))),
    candidateDigest: sha256(canonical(sortedViews(proposed))),
    expected: sortedViews(expected),
    excludedCandidateTargets: [...proposed.keys()]
      .filter((id) => id !== "publicDiscovery")
      .sort(),
  };
}

export function verifyPublicDiscoveryPartition(
  baseline,
  candidate,
  targets,
  actual,
) {
  const partition = publicDiscoveryPartition(baseline, candidate, targets);
  assert(
    exact(sortedViews(inventory(actual)), partition.expected),
    "SUCCESSOR_FUNCTION_PARTITION_DRIFT",
  );
  return {
    status: "FUNCTION_PARTITION_MATCHED_ONLY",
    digest: sha256(canonical(partition.expected)),
  };
}
