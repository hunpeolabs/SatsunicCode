// Trusted author-tooling check only. Learner Python never invokes JS/TS or this file.
const fs = require("node:fs"),
  path = require("node:path"),
  crypto = require("node:crypto");
const root = path.resolve(__dirname, "../../../..");
const compiled = process.env.PYTHON_AUTHOR_COMPILED_ROOT;
if (!compiled || !path.resolve(compiled).startsWith("/private/tmp/"))
  throw Error("PRIVATE_COMPILED_AUTHOR_ROOT_REQUIRED");
const { authoredKits } = require(
  path.join(compiled, "content/private/dsa/authored.js"),
);
const { authoredProblems } = require(
  path.join(compiled, "content/original/dsa/authored.js"),
);
const { seededAuthorRandom } = require(
  path.join(compiled, "content/private/dsa/author-kit.js"),
);
const { matchesJsonFixture } = require(
  path.join(compiled, "functions/src/execution/json-grader.js"),
);
const sha = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");
const mode = process.argv[2],
  temporary = process.argv[3];
if (!temporary || !path.resolve(temporary).startsWith("/private/tmp/"))
  throw Error("PRIVATE_TEMP_DIRECTORY_REQUIRED");
if (mode === "export") {
  const families = process.argv.slice(4),
    index = JSON.parse(
      fs.readFileSync(
        path.join(root, "content/original/dsa/public-index.generated.json"),
        "utf8",
      ),
    );
  const selected = index.entries.filter(
    (row) =>
      row.interface === "json-solve-v1" &&
      row.languages.includes("python") &&
      (!families.length || families.includes(row.chunk)),
  );
  const kits = new Map(authoredKits.map((k) => [k.slug, k])),
    problems = new Map(authoredProblems.map((p) => [p.slug, p]));
  const rows = selected.map((row) => {
    const kit = kits.get(row.slug),
      problem = problems.get(row.slug),
      random = seededAuthorRandom(1729 + Number(row.revision.split("-")[1]));
    if (!kit || !problem || problem.revision !== row.revision)
      throw Error("AUTHOR_CURRENT_REVISION_MISMATCH");
    const seen = new Set(),
      cases = [];
    for (const raw of [
      ...problem.examples.map((e) => e.input),
      kit.maximumCase,
      ...Array.from({ length: 32 }, () => kit.random(random)),
    ]) {
      const input = kit.schema.parse(raw),
        key = JSON.stringify(input);
      if (seen.has(key)) continue;
      seen.add(key);
      cases.push({
        caseId: "case-" + String(cases.length).padStart(4, "0"),
        input,
        expected: kit.oracle(input),
      });
    }
    return {
      slug: row.slug,
      revision: row.revision,
      comparison: problem.comparison,
      cases,
    };
  });
  const filename = path.join(temporary, "corpus.json");
  fs.writeFileSync(
    filename,
    JSON.stringify({ format: "author-local-corpus-v1", problems: rows }) + "\n",
    { mode: 0o600, flag: "wx" },
  );
  console.log(
    JSON.stringify({
      programs: rows.length,
      cases: rows.reduce((n, r) => n + r.cases.length, 0),
      privateCorpus: filename,
      providerCalls: 0,
    }),
  );
} else if (mode === "compare") {
  const corpus = JSON.parse(
      fs.readFileSync(path.join(temporary, "corpus.json"), "utf8"),
    ),
    actual = JSON.parse(
      fs.readFileSync(path.join(temporary, "python-actual.json"), "utf8"),
    );
  const manifest = JSON.parse(
    fs.readFileSync(path.join(__dirname, "manifest.json"), "utf8"),
  );
  const bindings = new Map(manifest.entries.map((row) => [row.slug, row]));
  if (
    !corpus.problems.length ||
    new Set(corpus.problems.map((p) => p.slug)).size !==
      corpus.problems.length ||
    new Set(actual.problems.map((p) => p.slug)).size !==
      actual.problems.length ||
    actual.problems.length !== corpus.problems.length
  )
    throw Error("INCOMPLETE_OR_DUPLICATE_PROGRAMS");
  const map = new Map(actual.problems.map((p) => [p.slug, p])),
    summaries = [];
  for (const problem of corpus.problems) {
    const run = map.get(problem.slug),
      binding = bindings.get(problem.slug);
    if (
      !run ||
      !binding ||
      run.revision !== problem.revision ||
      binding.revision !== problem.revision ||
      binding.comparison !== problem.comparison ||
      run.sourceSHA256 !== binding.sourceSHA256 ||
      sha(fs.readFileSync(path.join(__dirname, binding.programPath))) !==
        run.sourceSHA256
    )
      throw Error("MISSING_OR_STALE_PROGRAM_BINDING");
    if (
      run.cases.length !== problem.cases.length ||
      new Set(run.cases.map((c) => c.caseId)).size !== run.cases.length ||
      new Set(problem.cases.map((c) => c.caseId)).size !== problem.cases.length
    )
      throw Error("INCOMPLETE_OR_DUPLICATE_CASES");
    const outputs = new Map(run.cases.map((c) => [c.caseId, c]));
    let passed = 0;
    const failed = [];
    for (const test of problem.cases) {
      const result = outputs.get(test.caseId);
      let matched = false;
      try {
        matched =
          !!result &&
          !result.errorType &&
          matchesJsonFixture(
            problem.comparison,
            test.input,
            test.expected,
            result.actual,
          );
      } catch {}
      if (matched) passed++;
      else
        failed.push({
          caseId: test.caseId,
          errorType: result?.errorType ?? "OUTPUT_MISMATCH",
          inputSHA256: sha(JSON.stringify(test.input)),
        });
    }
    summaries.push({
      slug: problem.slug,
      revision: problem.revision,
      sourceSHA256: run.sourceSHA256,
      cases: problem.cases.length,
      passed,
      failed,
    });
  }
  const report = {
    scope: "LOCAL_PYTHON_ALGORITHM_PREPARATION_NOT_SEALED_OCI",
    localPython: actual.localPython,
    corpusSHA256: sha(fs.readFileSync(path.join(temporary, "corpus.json"))),
    programs: summaries.length,
    cases: summaries.reduce((n, r) => n + r.cases, 0),
    passed: summaries.reduce((n, r) => n + r.passed, 0),
    failed: summaries.reduce((n, r) => n + r.failed.length, 0),
    summaries,
  };
  const reportFile = path.join(
    __dirname,
    "local-check-" +
      sha(corpus.problems.map((p) => p.slug).join(",")).slice(0, 12) +
      ".json",
  );
  fs.writeFileSync(reportFile, JSON.stringify(report, null, 2) + "\n");
  console.log(
    JSON.stringify({
      programs: report.programs,
      cases: report.cases,
      passed: report.passed,
      failed: report.failed,
      reportFile,
    }),
  );
  if (report.failed) process.exitCode = 1;
} else throw Error("EXPORT_OR_COMPARE_REQUIRED");
