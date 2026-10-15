// Compatibility entry point: committed portable orchestrator, fresh fixture per engine.
const { spawnSync } = require("node:child_process");
const path = require("node:path");
const { repo, createAllocation } = require("../release/e2e/runtime.cjs");
const engines = process.argv.slice(2);
if (
  !engines.length ||
  new Set(engines).size !== engines.length ||
  engines.some((b) => !["chromium", "firefox", "webkit"].includes(b))
)
  throw Error("Explicit known engines required");
const reports = createAllocation("lane");
console.log(`Evidence directory: ${reports}`);
const child = spawnSync(
  path.join(repo, "node_modules/node/bin/node"),
  [
    path.join(repo, "tests/release/e2e/run-lane.cjs"),
    "studio-publishing",
    "--browsers",
    engines.join(","),
    "--run-id",
    require("node:crypto").randomUUID(),
    "--report-dir",
    reports,
  ],
  { cwd: repo, stdio: "inherit" },
);
if (child.error) throw child.error;
process.exitCode = child.status ?? 1;
