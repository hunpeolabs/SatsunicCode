// Studio-only scheduling and raw evidence contract; no provider operations.
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const GROUPS = Object.freeze({
  navigation: [
    "mobile deep link, breakpoint, all destinations, keyboard and semantic table",
    "axe WCAG AA on Studio modules, VI/EN light/dark",
  ],
  management: [
    "import locks source/file/step during validation and uncertainty",
    "editor confirmed save with failed detail read offers compare without replaying write",
    "editor lost save response locks input and retries the original confirmed intent once",
    "community and compensation navigation resets kind, details and paging",
    "project queue tab resets its cursor and assignment selection",
    "reviewer-only activity makes no unauthorized or hidden-tab requests",
    "team access uses four steps, validates and preserves canceled navigation",
    "management tabs load only visible authorized resources and share labels",
    "account change hides previous management scope while capabilities load",
    "compact desktop table keeps action labels readable and scrolls with the keyboard",
  ],
  learner: [
    "axe WCAG AA on published project and roadmap readers, EN dark at390px",
    "project language change protects canceled draft and permits explicit discard",
    "project offline before write then retry keeps exact intent and one durable revision",
    "project committed write with lost response retries receipt without duplicate revision or input edits",
    "roadmap pending and uncertain progress cannot be edited; lost response is idempotent",
    "slug project cancel protects draft when translated publication is absent",
    "project upload and submission cannot overlap or lose an artifact",
    "project history pagination retains unsaved milestone selection",
    "file-only project draft survives canceled slug language change",
    "project and lab direct links honor URL language over preference",
  ],
  identity: [
    "identity long publication keys keep both projects separate through begin save and reload",
    "identity matching legacy work retains progress submissions and key at320px in English",
    "identity mismatched legacy work remains untouched while selected project starts separately",
    "identity wrong canonical version fails closed without a legacy fallback or editable work",
    "identity canonical lookup failure offers keyboard retry without creating work",
    "identity legacy lookup failure offers keyboard retry without creating work",
    "identity late publication lookup cannot replace the selected project",
    "identity account change ignores the old owner's delayed work and reads only current own work",
    "identity mismatched refreshed work removes actions and retry restores verified data",
    "identity canceled language change keeps the draft without another lookup",
  ],
});
for (const titles of Object.values(GROUPS)) Object.freeze(titles);
const LANES = Object.freeze({
  "general-studio": Object.freeze({
    spec: "studio-hardening.spec.ts",
    groups: Object.freeze(["navigation", "management", "learner"]),
  }),
  "general-studio-identity": Object.freeze({
    spec: "studio-identity.spec.ts",
    groups: Object.freeze(["identity"]),
  }),
});
const isStudioLane = (name) => Object.hasOwn(LANES, name);
function laneGroups(lane) {
  if (!isStudioLane(lane)) throw Error("UNKNOWN_STUDIO_LANE");
  return LANES[lane].groups;
}
const BROWSER_BUDGET_MS = 540000,
  PROCESS_BUDGET_MS = 600000;
const sha = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
function rows(report) {
  const out = [];
  function visit(suites) {
    for (const suite of suites ?? []) {
      for (const spec of suite.specs ?? [])
        for (const test of spec.tests ?? [])
          out.push({
            id: spec.id,
            file: spec.file ?? suite.file,
            title: spec.title,
            test,
          });
      visit(suite.suites);
    }
  }
  visit(report.suites);
  return out;
}
function select(report, name) {
  const titles = GROUPS[name];
  if (!titles) throw Error("UNKNOWN_STUDIO_SEGMENT");
  const result = structuredClone(report);
  function filter(suites) {
    return (suites ?? [])
      .map((s) => ({
        ...s,
        specs: (s.specs ?? []).filter((x) => titles.includes(x.title)),
        suites: filter(s.suites),
      }))
      .filter((s) => s.specs.length || s.suites.length);
  }
  result.suites = filter(result.suites);
  return result;
}
function plan(discovery, lane = "general-studio") {
  const names = laneGroups(lane),
    expected = names.flatMap((name) => GROUPS[name]),
    found = rows(discovery).map((r) => r.title);
  if (
    discovery.errors?.length ||
    new Set(found).size !== found.length ||
    JSON.stringify([...found].sort()) !== JSON.stringify([...expected].sort())
  )
    throw Error("STUDIO_COVERAGE_CHANGED");
  return names.map((name) => ({
    name,
    discovery: select(discovery, name),
    grep:
      "(?:" +
      GROUPS[name]
        .map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("|") +
      ")$",
  }));
}
function remaining(spent) {
  if (!Number.isFinite(spent) || spent < 0 || spent >= BROWSER_BUDGET_MS)
    throw Error("STUDIO_BROWSER_BUDGET_EXHAUSTED");
  return {
    globalTimeout: Math.floor(BROWSER_BUDGET_MS - spent),
    processTimeout: Math.floor(PROCESS_BUDGET_MS - spent),
  };
}
function merge(reports) {
  if (!reports.length) throw Error("MISSING_STUDIO_SEGMENTS");
  const result = structuredClone(reports[0]);
  result.suites = reports.flatMap((r) => r.suites);
  result.errors = reports.flatMap((r) => r.errors ?? []);
  result.stats = {
    ...result.stats,
    duration: reports.reduce((n, r) => n + (r.stats?.duration ?? 0), 0),
    expected: reports.reduce((n, r) => n + (r.stats?.expected ?? 0), 0),
    unexpected: reports.reduce((n, r) => n + (r.stats?.unexpected ?? 0), 0),
    skipped: reports.reduce((n, r) => n + (r.stats?.skipped ?? 0), 0),
    flaky: reports.reduce((n, r) => n + (r.stats?.flaky ?? 0), 0),
  };
  return result;
}
function verifySegments(
  directory,
  discovery,
  combined,
  proof,
  inputDigest,
  browser,
  lane = "general-studio",
) {
  const { verifyResults } = require("./evidence.cjs");
  const expected = plan(discovery, lane),
    reports = [];
  if (
    proof?.format !== "feedcode-studio-segments-v2" ||
    proof.lane !== lane ||
    proof.segments?.length !== expected.length
  )
    throw Error("MISSING_STUDIO_SEGMENTS");
  let spent = 0;
  expected.forEach((group, i) => {
    const record = proof.segments[i],
      budgets = remaining(spent);
    if (
      record.name !== group.name ||
      record.cleanup !== "FREE_BIND_VERIFIED" ||
      record.inputDigest !== inputDigest ||
      record.endInputDigest !== inputDigest ||
      record.globalTimeout !== budgets.globalTimeout ||
      record.processTimeout !== budgets.processTimeout ||
      !Number.isFinite(record.browserMs) ||
      record.browserMs < 0 ||
      record.browserMs > budgets.processTimeout
    )
      throw Error("INVALID_STUDIO_SEGMENT_PROOF");
    const dir = path.join(directory, "studio-segments", group.name);
    const d = fs.readFileSync(path.join(dir, "discovery.json")),
      b = fs.readFileSync(path.join(dir, "results.json"));
    if (sha(d) !== record.discoveryHash || sha(b) !== record.resultsHash)
      throw Error("STUDIO_SEGMENT_HASH_MISMATCH");
    const parsed = JSON.parse(d),
      result = JSON.parse(b);
    if (JSON.stringify(parsed) !== JSON.stringify(group.discovery))
      throw Error("STUDIO_SEGMENT_DISCOVERY_MISMATCH");
    verifyResults(parsed, result, [LANES[lane].spec], browser);
    reports.push(result);
    spent += record.browserMs;
  });
  if (
    spent > PROCESS_BUDGET_MS ||
    proof.browserMs !== spent ||
    JSON.stringify(merge(reports)) !== JSON.stringify(combined)
  )
    throw Error("STUDIO_SEGMENT_UNION_MISMATCH");
  verifyResults(discovery, combined, [LANES[lane].spec], browser);
  return true;
}
module.exports = {
  GROUPS,
  LANES,
  isStudioLane,
  BROWSER_BUDGET_MS,
  PROCESS_BUDGET_MS,
  rows,
  select,
  plan,
  remaining,
  merge,
  verifySegments,
};
