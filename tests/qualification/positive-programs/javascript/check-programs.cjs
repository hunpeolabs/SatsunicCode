// Parse-only local preparation; this never executes learner program text.
const fs = require("node:fs"),
  path = require("node:path"),
  { spawnSync } = require("node:child_process"),
  { createHash } = require("node:crypto");
const acorn = require("acorn"),
  walk = require("acorn-walk"),
  { stripTypeScriptTypes } = require("node:module");
const root = path.resolve(__dirname, "../../../.."),
  node = path.join(root, "node_modules/node/bin/node"),
  sha = (x) => createHash("sha256").update(x).digest("hex");
for (const language of ["javascript", "typescript"]) {
  const dir = path.join(
      root,
      "tests/qualification/positive-programs",
      language,
    ),
    manifest = JSON.parse(fs.readFileSync(path.join(dir, "manifest.json"))),
    started = performance.now(),
    rows = [];
  for (const entry of manifest.entries) {
    const source = fs.readFileSync(path.join(root, entry.validSourcePath));
    if (sha(source) !== entry.sourceSha256) throw Error("PROGRAM_HASH_DRIFT");
    const parsed = acorn.parse(
      language === "typescript"
        ? stripTypeScriptTypes(source.toString())
        : source.toString(),
      { ecmaVersion: "latest", sourceType: "module" },
    );
    let imports = 0,
      capabilities = 0;
    walk.simple(parsed, {
      ImportDeclaration() {
        imports++;
      },
      ImportExpression() {
        imports++;
      },
      Identifier(n) {
        if (
          ["process", "require", "eval", "fetch", "WebSocket"].includes(n.name)
        )
          capabilities++;
      },
    });
    const namedSolve = parsed.body.some(
      (n) =>
        n.type === "ExportNamedDeclaration" &&
        n.declaration?.type === "FunctionDeclaration" &&
        n.declaration.id.name === "solve",
    );
    if (imports || capabilities || !namedSolve)
      throw Error("STATIC_LEARNER_INTERFACE_OR_CAPABILITY_AUDIT_FAILED");
    const args =
      language === "typescript"
        ? ["--experimental-strip-types", "--check", entry.validSourcePath]
        : ["--check", entry.validSourcePath];
    const at = performance.now(),
      checked = spawnSync(node, args, {
        cwd: root,
        encoding: "utf8",
        timeout: 10000,
        maxBuffer: 4096,
      });
    rows.push({
      slug: entry.slug,
      revision: entry.revision,
      interface: entry.interface,
      publicArtifactHash: entry.publicArtifactHash,
      sourceSha256: entry.sourceSha256,
      bytes: source.byteLength,
      namedSolveExport: namedSolve,
      runtimeImports: imports,
      forbiddenCapabilities: capabilities,
      exitCode: checked.status,
      elapsedMs: performance.now() - at,
      status:
        checked.status === 0 ? "SYNTAX_PASSED_LOCAL_ONLY" : "SYNTAX_FAILED",
      error:
        checked.status === 0
          ? undefined
          : (checked.error?.code ?? "NODE_CHECK_FAILED"),
    });
  }
  const report = {
    scope: "OWNED_ALGORITHM_SOURCE_LOCAL_PARSE_PREPARATION_ONLY",
    status: rows.every((r) => r.exitCode === 0)
      ? "PASSED_PREPARATION_NOT_RUNTIME_QUALIFIED"
      : "FAILED",
    language,
    node: process.version,
    manifestSha256: sha(fs.readFileSync(path.join(dir, "manifest.json"))),
    total: rows.length,
    passed: rows.filter((r) => r.exitCode === 0).length,
    failed: rows.filter((r) => r.exitCode !== 0).length,
    elapsedMs: performance.now() - started,
    learnerExecution: "NOT_RUN",
    wrapper: "NOT_RUN",
    sealedOci: "NOT_RUN",
    provider: "NOT_RUN",
    rows,
  };
  report.elapsedSeconds = report.elapsedMs / 1000;
  fs.writeFileSync(
    path.join(dir, "compile-report.json"),
    JSON.stringify(report, null, 2) + "\n",
  );
  console.log(
    `${language}: ${report.passed}/${report.total} syntax checks, ${report.elapsedMs.toFixed(1)}ms / ${report.elapsedSeconds.toFixed(3)}s`,
  );
  if (report.failed) process.exitCode = 1;
}
