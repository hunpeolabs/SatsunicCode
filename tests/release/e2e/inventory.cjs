const fs = require("node:fs"),
  path = require("node:path");
const { repo } = require("./runtime.cjs");
const inventory = require("./inventory.json");
function validateInventory(
  value = inventory,
  files = fs
    .readdirSync(path.join(repo, "tests/e2e"))
    .filter((f) => f.endsWith(".spec.ts")),
) {
  if (value.format !== "feedcode-e2e-lanes-v1")
    throw Error("INVALID_INVENTORY");
  const seen = new Set();
  for (const [name, lane] of Object.entries(value.lanes)) {
    if (
      !/^[a-z-]+$/.test(name) ||
      !Array.isArray(lane.specs) ||
      !lane.specs.length ||
      !Array.isArray(lane.browsers) ||
      !lane.browsers.length
    )
      throw Error("INVALID_LANE");
    if (
      new Set(lane.browsers).size !== lane.browsers.length ||
      lane.browsers.some((b) => !["chromium", "firefox", "webkit"].includes(b))
    )
      throw Error("INVALID_BROWSER");
    for (const spec of lane.specs) {
      if (
        !/^[a-z0-9-]+\.spec\.ts$/.test(spec) ||
        seen.has(spec) ||
        !files.includes(spec)
      )
        throw Error("DUPLICATE_OR_UNKNOWN_SPEC");
      seen.add(spec);
    }
  }
  if (files.some((f) => !seen.has(f)) || seen.size !== files.length)
    throw Error("UNASSIGNED_SPEC");
  if (value.lanes["native-observers"]?.browsers.join() !== "chromium")
    throw Error("CDP_CHROMIUM_REQUIRED");
  return value;
}
function getLane(name, browser) {
  const lane = validateInventory().lanes[name];
  if (!lane || !lane.browsers.includes(browser))
    throw Error("UNKNOWN_LANE_OR_BROWSER");
  return lane;
}
function portabilityIssues(
  lane,
  read = (file) => fs.readFileSync(path.join(repo, "tests/e2e", file), "utf8"),
) {
  return lane.specs.flatMap((file) => {
    const text = read(file);
    const issues = [];
    for (const [i, line] of text.split("\n").entries())
      if (/\/@fs\/Users\/|\/private\/tmp\//.test(line))
        issues.push({ file, line: i + 1, reason: "DEVELOPER_ABSOLUTE_PATH" });
    if (
      file === "projects-data.spec.ts" &&
      text.includes("**/src/firebase.ts") &&
      text.includes(".replace(")
    )
      issues.push({
        file,
        line: 1,
        reason: "FIREBASE_LITERAL_REWRITE_STALE_REQUIRES_OWNER_ADAPTER",
      });
    return issues;
  });
}
module.exports = { inventory, validateInventory, getLane, portabilityIssues };
if (require.main === module) {
  const value = validateInventory();
  if (process.argv[2] === "--matrix")
    console.log(
      JSON.stringify({
        include: Object.entries(value.lanes).flatMap(([lane, v]) =>
          v.browsers.map((browser) => ({ lane, browser })),
        ),
      }),
    );
  else if (process.argv[2] === "--preflight") {
    const issues = Object.entries(value.lanes).flatMap(([lane, v]) =>
      portabilityIssues(v).map((issue) => ({ lane, ...issue })),
    );
    console.log(
      JSON.stringify(
        { status: issues.length ? "BLOCKED" : "PASSED", issues },
        null,
        2,
      ),
    );
    if (issues.length) process.exitCode = 1;
  } else throw Error("Use --matrix or --preflight");
}
