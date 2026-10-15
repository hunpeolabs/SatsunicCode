import { execFile } from "node:child_process";
import { promisify } from "node:util";
const execute = promisify(execFile);
const phases = new Set([
  "ACTOR_PERMISSION",
  "QUALITY_JOBS",
  "PROOF_RUN",
  "PROOF_ARTIFACT",
  "PROOF_ARCHIVE",
  "RECOVERY_RUN",
  "RECOVERY_ARTIFACT",
  "RECOVERY_ARCHIVE",
]);
export async function githubRead(
  endpoint,
  phase,
  options = {},
  executePort = execute,
) {
  if (!phases.has(phase)) throw new Error("GITHUB_READ_PHASE_INVALID");
  try {
    return await executePort("gh", ["api", endpoint], {
      encoding: "utf8",
      timeout: 30000,
      maxBuffer: 1024 * 1024,
      ...options,
    });
  } catch (error) {
    const match =
      typeof error?.stderr === "string"
        ? error.stderr.match(/\(HTTP ([1-5][0-9]{2})\)/)
        : null;
    throw new Error(`GITHUB_${phase}_FAILED_${match ? match[1] : "UNKNOWN"}`);
  }
}
