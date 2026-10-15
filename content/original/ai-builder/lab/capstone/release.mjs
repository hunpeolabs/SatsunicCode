import { createHash } from "node:crypto";
export const identity = (files) =>
  createHash("sha256")
    .update(
      JSON.stringify(
        Object.fromEntries(
          Object.entries(files).sort(([a], [b]) => a.localeCompare(b)),
        ),
      ),
    )
    .digest("hex");
// Evidence is a local artifact contract, not an autonomous deployment approval.
export function releaseGate(files, evidence) {
  if (
    !evidence ||
    evidence.candidate !== identity(files) ||
    evidence.environment !== "isolated-local" ||
    !Array.isArray(evidence.checks) ||
    [...evidence.checks].some(
      (check) =>
        !check ||
        typeof check !== "object" ||
        Array.isArray(check) ||
        typeof check.name !== "string",
    ) ||
    new Set(evidence.checks.map((check) => check.name)).size !==
      evidence.checks.length
  )
    return "NO_GO";
  for (const name of ["api", "database", "workshops", "ui", "restore"]) {
    const check = evidence.checks.find((c) => c.name === name);
    if (
      !check ||
      check.status !== "PASSED" ||
      check.candidate !== evidence.candidate ||
      typeof check.artifact !== "string" ||
      !check.artifact.trim()
    )
      return "NO_GO";
  }
  return "LOCAL_ACCEPTANCE_ONLY";
}
