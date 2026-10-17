import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { assert, canonical, sha256 } from "./core.mjs";
import {
  githubSuccessorReader,
  retrieveSuccessorBundles,
  verifySuccessorBundles,
} from "./successor-bundle.mjs";

export function successorWorkflowContext(env) {
  assert(
    env.GITHUB_ACTIONS === "true" &&
      env.GITHUB_REPOSITORY === "phamhungptithcm/SatsunicCode" &&
      env.GITHUB_REPOSITORY_ID === "1403508327" &&
      env.GITHUB_REF === "refs/heads/main" &&
      env.GITHUB_WORKFLOW_REF ===
        "phamhungptithcm/SatsunicCode/.github/workflows/release.yml@refs/heads/main" &&
      env.GITHUB_EVENT_NAME === "workflow_dispatch" &&
      env.RELEASE_STAGE === "release-reviewed-successor" &&
      /^[a-f0-9]{40}$/.test(env.GITHUB_SHA ?? "") &&
      /^[1-9]\d*$/.test(env.GITHUB_RUN_ID ?? "") &&
      /^[1-9]\d*$/.test(env.GITHUB_RUN_ATTEMPT ?? ""),
    "SUCCESSOR_TRUSTED_WORKFLOW_REQUIRED",
  );
  return {
    revision: env.GITHUB_SHA,
    runId: env.GITHUB_RUN_ID,
    runAttempt: env.GITHUB_RUN_ATTEMPT,
  };
}

export async function admitSuccessor(
  reference,
  destination,
  env = process.env,
) {
  const execution = successorWorkflowContext(env);
  assert(
    reference.revision === execution.revision &&
      String(reference.runId) !== execution.runId,
    "SUCCESSOR_COMPLETED_SEPARATE_PRODUCER_REQUIRED",
  );
  // Cloud credentials are neither acquired nor inspected by this stage.
  const reader = githubSuccessorReader(env.GITHUB_TOKEN);
  const metadata = await retrieveSuccessorBundles(
    reference,
    destination,
    reader,
    Date.now,
  );
  const admission = await verifySuccessorBundles(
    reference,
    destination,
    metadata,
  );
  const receipt = { ...admission, execution };
  await fs.writeFile(
    path.join(destination, "admission.json"),
    canonical(receipt) + "\n",
    { flag: "wx", mode: 0o600 },
  );
  return { status: receipt.status, admissionHash: sha256(canonical(receipt)) };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href
) {
  try {
    const [phase, referenceFile, destination] = process.argv.slice(2);
    assert(
      phase === "admit" && referenceFile && destination,
      "SUCCESSOR_ONLY_READONLY_ADMISSION_IMPLEMENTED",
    );
    const stat = await fs.lstat(referenceFile);
    assert(
      stat.isFile() && !stat.isSymbolicLink() && stat.size <= 16384,
      "SUCCESSOR_REFERENCE_FILE_INVALID",
    );
    console.log(
      JSON.stringify(
        await admitSuccessor(
          JSON.parse(await fs.readFile(referenceFile, "utf8")),
          path.resolve(destination),
        ),
      ),
    );
  } catch (error) {
    console.error(
      /^SUCCESSOR_[A-Z0-9_]+$/.test(error?.message ?? "")
        ? error.message
        : "SUCCESSOR_ADMISSION_REJECTED",
    );
    process.exitCode = 1;
  }
}
