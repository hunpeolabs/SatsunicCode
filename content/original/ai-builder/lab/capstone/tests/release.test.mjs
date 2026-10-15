import { test } from "node:test";
import assert from "node:assert/strict";
import { identity, releaseGate } from "../release.mjs";
const files = { "app.mjs": "hash-a", "server.mjs": "hash-b" },
  candidate = identity(files),
  checks = ["api", "database", "workshops", "ui", "restore"].map((name) => ({
    name,
    candidate,
    status: "PASSED",
    artifact: name + ".log",
  })),
  evidence = { candidate, environment: "isolated-local", checks };
test("matching local evidence qualifies only local acceptance", () =>
  assert.equal(releaseGate(files, evidence), "LOCAL_ACCEPTANCE_ONLY"));
for (const [name, bundle] of [
  ["sparse check", { ...evidence, checks: [, ...checks] }],
  ["null check", { ...evidence, checks: [null] }],
  ["malformed extra check", { ...evidence, checks: [...checks, null] }],
  ["primitive check", { ...evidence, checks: [42] }],
  ["duplicate check", { ...evidence, checks: [...checks, checks[0]] }],
  ["stale candidate", { ...evidence, candidate: "old" }],
  ["missing restore", { ...evidence, checks: checks.slice(0, 4) }],
  ["wrong environment", { ...evidence, environment: "production" }],
  [
    "stale check",
    { ...evidence, checks: checks.map((c) => ({ ...c, candidate: "old" })) },
  ],
  [
    "not run",
    { ...evidence, checks: checks.map((c) => ({ ...c, status: "NOT_RUN" })) },
  ],
  [
    "missing artifact",
    { ...evidence, checks: checks.map((c) => ({ ...c, artifact: "" })) },
  ],
])
  test(name, () => assert.equal(releaseGate(files, bundle), "NO_GO"));
test("a changed file invalidates earlier evidence", () =>
  assert.equal(releaseGate({ ...files, "app.mjs": "new" }, evidence), "NO_GO"));
