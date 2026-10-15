import {
  mkdtemp,
  mkdir,
  readFile,
  writeFile,
  readdir,
  lstat,
  appendFile,
} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";
import { loadPolicy } from "./policy.mjs";
import { assert, safeCode } from "./core.mjs";
const execute = promisify(execFile);
export {
  validateProofReference,
  validateProofMetadata,
} from "./proof-reference.mjs";
import {
  validateProofReference,
  validateProofMetadata,
} from "./proof-reference.mjs";
async function validateFiles(directory, adapter) {
  const expected = [
    "admission.json",
    "assessment.json",
    "runtime-bindings.json",
  ];
  if (adapter === "kms")
    expected.push(...expected.map((name) => `${name}.signature.json`));
  assert(
    (await readdir(directory)).sort().join(",") === expected.sort().join(","),
    "UNEXPECTED_PROOF_BUNDLE_CONTENT",
  );
  for (const file of expected) {
    const full = path.join(directory, file),
      stat = await lstat(full);
    assert(
      stat.isFile() && !stat.isSymbolicLink() && stat.size <= 1024 * 1024,
      "INVALID_PROOF_BUNDLE_FILE",
    );
    JSON.parse(await readFile(full, "utf8"));
  }
}
export async function acquireEvidence(
  policy,
  destination,
  executePort = execute,
  selectors = process.env,
) {
  assert(policy.mode !== "prepare", "PREPARE_CANNOT_ACQUIRE_LIVE_AUTHORITY");
  const reference = validateProofReference({
    ...(policy.mode === "bootstrap" ? policy.bootstrap : policy.baseline),
    runId: Number(selectors.RELEASE_PROOF_RUN_ID),
    artifactId: Number(selectors.RELEASE_PROOF_ARTIFACT_ID),
    revision: selectors.RELEASE_PROOF_REVISION,
  });
  const api = async (endpoint) =>
    JSON.parse(
      (
        await executePort("gh", ["api", endpoint], {
          encoding: "utf8",
          timeout: 30000,
          maxBuffer: 1024 * 1024,
        })
      ).stdout,
    );
  const run = await api(
      `repos/${policy.repository}/actions/runs/${reference.runId}`,
    ),
    artifact = await api(
      `repos/${policy.repository}/actions/artifacts/${reference.artifactId}`,
    );
  validateProofMetadata(reference, policy, run, artifact);
  await mkdir(destination, { recursive: false });
  assert(
    Number.isSafeInteger(artifact.size_in_bytes) &&
      artifact.size_in_bytes > 0 &&
      artifact.size_in_bytes <= 3 * 1024 * 1024,
    "PROOF_ARCHIVE_SIZE_FORBIDDEN",
  );
  const { stdout: bytes } = await executePort(
    "gh",
    [
      "api",
      `repos/${policy.repository}/actions/artifacts/${reference.artifactId}/zip`,
    ],
    { encoding: "buffer", timeout: 30000, maxBuffer: 4 * 1024 * 1024 },
  );
  const archive = path.join(path.dirname(destination), "proof.zip");
  await writeFile(archive, bytes, { mode: 0o600 });
  const { stdout: listing } = await executePort("unzip", ["-Z1", archive], {
    encoding: "utf8",
    timeout: 10000,
    maxBuffer: 4096,
  });
  const names = listing.trim().split("\n").sort();
  const expected = [
    "admission.json",
    "assessment.json",
    "runtime-bindings.json",
  ];
  if (policy.provenance.adapter === "kms")
    expected.push(...expected.map((name) => `${name}.signature.json`));
  assert(
    names.join(",") === expected.sort().join(","),
    "UNEXPECTED_PROOF_BUNDLE_CONTENT",
  );
  for (const file of names) {
    const { stdout } = await executePort("unzip", ["-p", archive, file], {
      encoding: "buffer",
      timeout: 10000,
      maxBuffer: 1024 * 1024,
    });
    JSON.parse(stdout.toString("utf8"));
    await writeFile(path.join(destination, file), stdout, { mode: 0o600 });
  }
  await validateFiles(destination, policy.provenance.adapter);
  return {
    RELEASE_ADMISSION_FILE: path.join(destination, "admission.json"),
    RELEASE_ASSESSMENT_FILE: path.join(destination, "assessment.json"),
    RELEASE_RUNTIME_BINDINGS_FILE: path.join(
      destination,
      "runtime-bindings.json",
    ),
    RELEASE_ADMISSION_REVISION: reference.revision,
  };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    const policy = await loadPolicy(),
      base = await mkdtemp(path.join(os.tmpdir(), "release-proof-")),
      files = await acquireEvidence(policy, path.join(base, "verified-input"));
    assert(process.env.GITHUB_ENV, "PROTECTED_WORKFLOW_ENV_REQUIRED");
    await appendFile(
      process.env.GITHUB_ENV,
      Object.entries(files)
        .map(([key, value]) => `${key}=${value}\n`)
        .join(""),
    );
    console.log(
      "EXACT_PROOF_ARTIFACT_ACQUIRED_SIGNATURE_VERIFICATION_STILL_REQUIRED",
    );
  } catch (error) {
    console.error(safeCode(error));
    process.exitCode = 1;
  }
}
