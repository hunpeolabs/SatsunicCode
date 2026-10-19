const { test } = require("node:test"),
  a = require("node:assert/strict"),
  fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const {
  GROUPS,
  LANES,
  plan,
  remaining,
  merge,
  verifySegments,
} = require("./studio-segments.cjs");
const { hash } = require("./evidence.cjs");
function fixture(lane = "general-studio") {
  const titles = LANES[lane].groups.flatMap((name) => GROUPS[name]);
  const report = {
    errors: [],
    suites: [
      {
        file: LANES[lane].spec,
        specs: titles.map((title, i) => ({
          id: "id" + i,
          file: LANES[lane].spec,
          title,
          tests: [
            {
              projectName: "chromium",
              expectedStatus: "passed",
              status: "expected",
              results: [{ status: "passed" }],
            },
          ],
        })),
      },
    ],
    stats: { expected: titles.length, duration: 1234 },
  };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "studio-segments-test-")),
    proof = {
      format: "feedcode-studio-segments-v2",
      lane,
      segments: [],
      browserMs: 0,
    },
    reports = [];
  for (const group of plan(report, lane)) {
    const dest = path.join(dir, "studio-segments", group.name);
    fs.mkdirSync(dest, { recursive: true });
    const d = JSON.stringify(group.discovery),
      b = JSON.stringify(group.discovery);
    fs.writeFileSync(path.join(dest, "discovery.json"), d);
    fs.writeFileSync(path.join(dest, "results.json"), b);
    proof.segments.push({
      name: group.name,
      cleanup: "FREE_BIND_VERIFIED",
      inputDigest: "seal",
      endInputDigest: "seal",
      ...remaining(proof.browserMs),
      browserMs: 1000,
      discoveryHash: hash(d),
      resultsHash: hash(b),
    });
    proof.browserMs += 1000;
    reports.push(group.discovery);
  }
  return { lane, dir, report, proof, combined: merge(reports) };
}
function check(f) {
  return verifySegments(
    f.dir,
    f.report,
    f.combined,
    f.proof,
    "seal",
    "chromium",
    f.lane,
  );
}
function using(fn) {
  const f = fixture();
  try {
    fn(f);
  } finally {
    fs.rmSync(f.dir, { recursive: true, force: true });
  }
}
test("exact22 primary tests assigned once; original dependent learner steps retain order", () =>
  using((f) => {
    a.equal(check(f), true);
    const g = GROUPS.learner;
    a.equal(
      g.indexOf(
        "project committed write with lost response retries receipt without duplicate revision or input edits",
      ),
      g.indexOf(
        "project offline before write then retry keeps exact intent and one durable revision",
      ) + 1,
    );
    for (const group of plan(f.report))
      for (const title of Object.values(GROUPS).flat())
        a.equal(
          new RegExp(group.grep).test(
            "chromium studio-hardening.spec.ts " + title,
          ),
          GROUPS[group.name].includes(title),
        );
  }));
for (const mode of ["missing", "duplicate", "unknown"])
  test("discovery rejects " + mode, () =>
    using((f) => {
      const specs = f.report.suites[0].specs;
      if (mode === "missing") specs.pop();
      if (mode === "duplicate") specs.push(specs[0]);
      if (mode === "unknown") specs[0].title = "new unassigned case";
      a.throws(() => plan(f.report), /COVERAGE/);
    }),
  );
for (const mode of [
  "missing",
  "reordered",
  "cleanup",
  "source",
  "reset-budget",
  "negative-duration",
  "overrun",
  "total",
])
  test("proof rejects " + mode, () =>
    using((f) => {
      const p = f.proof;
      if (mode === "missing") p.segments.pop();
      if (mode === "reordered") p.segments.reverse();
      if (mode === "cleanup") p.segments[0].cleanup = "FAILED";
      if (mode === "source") p.segments[0].endInputDigest = "different";
      if (mode === "reset-budget") p.segments[1].globalTimeout = 540000;
      if (mode === "negative-duration") p.segments[0].browserMs = -1;
      if (mode === "overrun") p.segments[0].browserMs = 600001;
      if (mode === "total") p.browserMs = 1;
      a.throws(() => check(f));
    }),
  );
test("missing raw result rejects", () =>
  using((f) => {
    fs.unlinkSync(path.join(f.dir, "studio-segments/navigation/results.json"));
    a.throws(() => check(f));
  }));
test("tampered raw bytes reject even if combined still says success", () =>
  using((f) => {
    fs.appendFileSync(
      path.join(f.dir, "studio-segments/navigation/results.json"),
      " ",
    );
    a.throws(() => check(f), /HASH/);
  }));
for (const mode of [
  "failed",
  "skipped",
  "retry",
  "missing",
  "duplicate",
  "global-error",
])
  test("rehashed raw " + mode + " still rejects", () =>
    using((f) => {
      const file = path.join(f.dir, "studio-segments/navigation/results.json"),
        r = JSON.parse(fs.readFileSync(file));
      const spec = r.suites[0].specs[0];
      if (mode === "failed") spec.tests[0].results[0].status = "failed";
      if (mode === "skipped") spec.tests[0].status = "skipped";
      if (mode === "retry") spec.tests[0].results.push({ status: "passed" });
      if (mode === "missing") r.suites[0].specs.pop();
      if (mode === "duplicate") r.suites[0].specs.push(spec);
      if (mode === "global-error") r.errors = [{ message: "failure" }];
      const b = JSON.stringify(r);
      fs.writeFileSync(file, b);
      f.proof.segments[0].resultsHash = hash(b);
      a.throws(() => check(f));
    }),
  );
test("combined report cannot omit or substitute a raw result", () =>
  using((f) => {
    f.combined.suites.pop();
    a.throws(() => check(f), /UNION/);
  }));
test("one shared browser and reporter budget, never fresh per group", () => {
  a.deepEqual(remaining(125000), {
    globalTimeout: 415000,
    processTimeout: 475000,
  });
  for (const v of [-1, NaN, Infinity, 540000, 600000])
    a.throws(() => remaining(v));
});

test("two owned lanes preserve the exact disjoint32-case Studio union", () => {
  const selected = Object.values(LANES).flatMap((l) => l.groups);
  a.deepEqual(selected, Object.keys(GROUPS));
  const titles = selected.flatMap((n) => GROUPS[n]);
  a.equal(titles.length, 32);
  a.equal(new Set(titles).size, 32);
  a.deepEqual(LANES["general-studio"].groups, [
    "navigation",
    "management",
    "learner",
  ]);
  a.deepEqual(LANES["general-studio-identity"].groups, ["identity"]);
});
test("identity lane verifies all10 raw cases and rejects foreign lane or filename", () => {
  const f = fixture("general-studio-identity");
  try {
    a.equal(check(f), true);
    a.equal(f.report.suites[0].specs.length, 10);
    a.throws(() => plan(f.report, "general-studio"), /COVERAGE/);
    f.proof.lane = "general-studio";
    a.throws(() => check(f), /MISSING_STUDIO_SEGMENTS/);
    f.proof.lane = f.lane;
    const file = path.join(f.dir, "studio-segments/identity/results.json");
    const raw = JSON.parse(fs.readFileSync(file));
    raw.suites[0].specs[0].file = "studio-hardening.spec.ts";
    const bytes = JSON.stringify(raw);
    fs.writeFileSync(file, bytes);
    f.proof.segments[0].resultsHash = hash(bytes);
    a.throws(() => check(f));
  } finally {
    fs.rmSync(f.dir, { recursive: true, force: true });
  }
});
test("unknown Studio lane cannot select or validate an alternate partition", () => {
  a.throws(
    () => plan({ suites: [] }, "general-studio-foreign"),
    /UNKNOWN_STUDIO_LANE/,
  );
});
