import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import os from "node:os";
import { assert, sha256 } from "./core.mjs";
import { githubRead } from "./github-read.mjs";
const execute = promisify(execFile),
  repository = "phamhungptithcm/SatsunicCode";
export function validatePriorJournal(record, run, artifact, journal) {
  assert(
    run.id === record.priorRunId &&
      run.head_sha === record.priorRevision &&
      run.run_attempt === record.priorRunAttempt &&
      run.status === "completed" &&
      run.conclusion === "failure" &&
      run.event === "workflow_dispatch" &&
      run.head_branch === "main" &&
      run.path === ".github/workflows/release.yml" &&
      run.repository?.id === 1403508327,
    "RECOVERY_PRIOR_WORKFLOW_INVALID",
  );
  assert(
    artifact.id === record.journalArtifactId &&
      artifact.name ===
        `deployment-${record.priorRevision}-${record.priorRunAttempt}` &&
      artifact.workflow_run?.id === record.priorRunId &&
      artifact.workflow_run?.head_sha === record.priorRevision &&
      artifact.digest === record.journalArtifactDigest &&
      artifact.expired === false,
    "RECOVERY_PRIOR_ARTIFACT_INVALID",
  );
  assert(
    journal.project === "satsuniccode" &&
      journal.revision === record.priorRevision &&
      journal.candidate === record.payloadHash &&
      journal.status === "PARTIAL_OR_FAILED" &&
      journal.mode === "bootstrap" &&
      journal.phase === "closed-bootstrap" &&
      journal.preflight?.previousFunctions?.length === 0,
    "RECOVERY_PRIOR_JOURNAL_INVALID",
  );
  assert(
    journal.steps?.length === 2 &&
      journal.steps[0].component === "indexes" &&
      journal.steps[0].status === "VERIFIED" &&
      journal.steps[1].component === "functions" &&
      journal.steps[1].status === "UNKNOWN_OR_FAILED",
    "RECOVERY_PRIOR_STAGE_INVALID",
  );
  assert(
    journal.preflight.previousHosting === record.previousHosting &&
      journal.preflight.previousRules.firestore ===
        record.previousRules["cloud.firestore"] &&
      journal.preflight.previousRules.storage ===
        record.previousRules[`firebase.storage/${record.storageBucket}`],
    "RECOVERY_PRIOR_BASELINE_MISMATCH",
  );
  return true;
}
export async function readPriorJournal(
  record,
  gh = githubRead,
  exec = execute,
) {
  const parse = async (endpoint, phase) =>
    JSON.parse((await gh(endpoint, phase)).stdout);
  const run = await parse(
    `repos/${repository}/actions/runs/${record.priorRunId}`,
    "RECOVERY_RUN",
  );
  const artifact = await parse(
    `repos/${repository}/actions/artifacts/${record.journalArtifactId}`,
    "RECOVERY_ARTIFACT",
  );
  assert(
    Number.isSafeInteger(artifact.size_in_bytes) &&
      artifact.size_in_bytes > 0 &&
      artifact.size_in_bytes <= 3 * 1024 * 1024,
    "RECOVERY_JOURNAL_SIZE_INVALID",
  );
  const { stdout: bytes } = await gh(
    `repos/${repository}/actions/artifacts/${record.journalArtifactId}/zip`,
    "RECOVERY_ARCHIVE",
    { encoding: "buffer", maxBuffer: 4 * 1024 * 1024 },
  );
  assert(
    "sha256:" + sha256(bytes) === record.journalArtifactDigest,
    "RECOVERY_JOURNAL_DIGEST_MISMATCH",
  );
  const dir = await mkdtemp(path.join(os.tmpdir(), "recovery-journal-"));
  try {
    const file = path.join(dir, "journal.zip");
    await writeFile(file, bytes, { mode: 0o600 });
    const { stdout: list } = await exec("unzip", ["-Z1", file], {
      encoding: "utf8",
      timeout: 10000,
      maxBuffer: 16384,
    });
    const names = list.trim().split("\n");
    const allowed = [
      "journal.json",
      "admission.json",
      "admission.json.signature.json",
      "assessment.json",
      "assessment.json.signature.json",
      "assessment-subject.json",
      "runtime-bindings.json",
      "runtime-bindings.json.signature.json",
    ];
    assert(
      names.length === new Set(names).size &&
        names.includes("journal.json") &&
        names.every((n) => allowed.includes(n)),
      "RECOVERY_JOURNAL_CONTENT_INVALID",
    );
    const { stdout } = await exec("unzip", ["-p", file, "journal.json"], {
      encoding: "utf8",
      timeout: 10000,
      maxBuffer: 1024 * 1024,
    });
    return validatePriorJournal(record, run, artifact, JSON.parse(stdout));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
