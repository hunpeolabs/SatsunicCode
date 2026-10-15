import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import os from "node:os";
import { assert, sha256, canonical } from "./core.mjs";
import { githubRead } from "./github-read.mjs";
import { normalizeResource } from "./bootstrap-recovery.mjs";
const execute = promisify(execFile),
  repo = "phamhungptithcm/SatsunicCode";
export function validateActiveJournal(r, s, run, artifact, files) {
  assert(
    run.id === r.priorRunId &&
      run.head_sha === r.priorRevision &&
      run.run_attempt === r.priorRunAttempt &&
      run.status === "completed" &&
      run.conclusion === "failure" &&
      run.event === "workflow_dispatch" &&
      run.head_branch === "main" &&
      run.path === ".github/workflows/release.yml" &&
      run.repository?.id === 1403508327,
    "ACTIVE_PRIOR_WORKFLOW_INVALID",
  );
  assert(
    artifact.id === r.journalArtifactId &&
      artifact.name === `deployment-${r.priorRevision}-${r.priorRunAttempt}` &&
      artifact.workflow_run?.id === r.priorRunId &&
      artifact.workflow_run?.head_sha === r.priorRevision &&
      artifact.digest === r.journalArtifactDigest &&
      artifact.expired === false,
    "ACTIVE_PRIOR_ARTIFACT_INVALID",
  );
  const j = files["journal.json"];
  assert(
    j?.project === "satsuniccode" &&
      j.revision === r.priorRevision &&
      j.candidate === r.payloadHash &&
      j.status === "PARTIAL_OR_FAILED" &&
      j.mode === "bootstrap" &&
      j.phase === "closed-bootstrap" &&
      j.preflight?.previousFunctions?.length === 76,
    "ACTIVE_PRIOR_JOURNAL_INVALID",
  );
  assert(
    j.steps?.length === 2 &&
      j.steps[0].component === "indexes" &&
      j.steps[0].status === "VERIFIED" &&
      j.steps[1].component === "functions" &&
      j.steps[1].status === "UNKNOWN_OR_FAILED" &&
      j.steps[1].code === "RECOVERY_EVENT_TARGET_INVALID",
    "ACTIVE_PRIOR_STAGE_INVALID",
  );
  assert(
    j.preflight.previousHosting === r.previousHosting &&
      j.preflight.previousRules.firestore ===
        r.previousRules["cloud.firestore"] &&
      j.preflight.previousRules.storage ===
        r.previousRules[`firebase.storage/${r.storageBucket}`],
    "ACTIVE_PRIOR_BASELINE_INVALID",
  );
  const base = [
    "journal.json",
    "admission.json",
    "admission.json.signature.json",
    "assessment.json",
    "assessment.json.signature.json",
    "assessment-subject.json",
    "runtime-bindings.json",
    "runtime-bindings.json.signature.json",
  ];
  const names = Object.keys(files),
    receipts = [];
  assert(
    base.every((n) => names.includes(n)) &&
      names.every(
        (n) =>
          base.includes(n) ||
          /^recovery-invoker-[A-Za-z][A-Za-z0-9]*\.(intent|verified)\.json$/.test(
            n,
          ),
      ),
    "ACTIVE_PRIOR_CONTENT_INVALID",
  );
  for (const n of names.filter((n) => n.endsWith(".verified.json"))) {
    const id = n.slice("recovery-invoker-".length, -".verified.json".length),
      v = files[n],
      intent = files[`recovery-invoker-${id}.intent.json`],
      sr = s.services.find((x) => x.function.split("/").at(-1) === id);
    assert(
      intent &&
        sr &&
        normalizeResource(v.service) === normalizeResource(sr.service.name) &&
        v.uid === sr.service.uid &&
        intent.service === v.service &&
        intent.uid === v.uid &&
        typeof intent.etag === "string" &&
        /^[a-f0-9]{64}$/.test(intent.desiredDigest) &&
        v.policyDigest === sha256(canonical(sr.policy)),
      "ACTIVE_PRIOR_RECEIPT_DRIFT",
    );
    receipts.push({
      id,
      service: v.service,
      uid: v.uid,
      policyDigest: v.policyDigest,
    });
  }
  assert(
    names.filter((n) => n.endsWith(".intent.json")).length === 21 &&
      receipts.length === 21 &&
      canonical(receipts.sort((a, b) => a.id.localeCompare(b.id))) ===
        canonical(r.verifiedInvokers),
    "ACTIVE_PRIOR_RECEIPT_INVENTORY_INVALID",
  );
  assert(
    files["runtime-bindings.json"].payloadHash === r.payloadHash &&
      files["runtime-bindings.json"].bootstrapContinuation &&
      files["assessment-subject.json"].revision === r.priorRevision,
    "ACTIVE_PRIOR_PROOF_LINEAGE_INVALID",
  );
  return true;
}
export async function readPriorActiveJournal(
  r,
  s,
  gh = githubRead,
  exec = execute,
) {
  const read = async (endpoint, phase) =>
    JSON.parse((await gh(endpoint, phase)).stdout);
  const run = await read(
      `repos/${repo}/actions/runs/${r.priorRunId}`,
      "RECOVERY_RUN",
    ),
    artifact = await read(
      `repos/${repo}/actions/artifacts/${r.journalArtifactId}`,
      "RECOVERY_ARTIFACT",
    );
  assert(
    Number.isSafeInteger(artifact.size_in_bytes) &&
      artifact.size_in_bytes > 0 &&
      artifact.size_in_bytes <= 3 * 1024 * 1024,
    "ACTIVE_JOURNAL_SIZE_INVALID",
  );
  const { stdout: bytes } = await gh(
    `repos/${repo}/actions/artifacts/${r.journalArtifactId}/zip`,
    "RECOVERY_ARCHIVE",
    { encoding: "buffer", maxBuffer: 4 * 1024 * 1024 },
  );
  assert(
    "sha256:" + sha256(bytes) === r.journalArtifactDigest,
    "ACTIVE_JOURNAL_DIGEST_MISMATCH",
  );
  const dir = await mkdtemp(path.join(os.tmpdir(), "active-journal-"));
  try {
    const zip = path.join(dir, "journal.zip");
    await writeFile(zip, bytes, { mode: 0o600 });
    const { stdout: list } = await exec("unzip", ["-Z1", zip], {
      encoding: "utf8",
      timeout: 10000,
      maxBuffer: 16384,
    });
    const names = list.trim().split("\n");
    assert(
      names.length === 50 &&
        new Set(names).size === names.length &&
        names.every((n) => /^[A-Za-z0-9.-]+$/.test(n)),
      "ACTIVE_JOURNAL_NAMES_INVALID",
    );
    const files = {};
    for (const n of names) {
      const { stdout } = await exec("unzip", ["-p", zip, n], {
        encoding: "utf8",
        timeout: 10000,
        maxBuffer: 1024 * 1024,
      });
      files[n] = JSON.parse(stdout);
    }
    return validateActiveJournal(r, s, run, artifact, files);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
