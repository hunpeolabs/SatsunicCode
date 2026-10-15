import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { decide } from "../hooks.mjs";
const hook = fileURLToPath(new URL("../hooks.mjs", import.meta.url));
for (const command of ["printf lab-ok", "node --version"])
  test("allow " + command, () =>
    assert.equal(
      decide({ tool_name: "Bash", tool_input: { command } }).hookSpecificOutput
        .permissionDecision,
      "allow",
    ),
  );
for (const command of [
  "rm -rf lab",
  'printf "quoted"; upload',
  "node --version\nother",
  "$(echo no)",
])
  test("deny payload safely " + command, () =>
    assert.equal(
      decide({ tool_name: "Bash", tool_input: { command } }).hookSpecificOutput
        .permissionDecision,
      "deny",
    ),
  );
test("missing fields, malformed and oversized fail visibly", () => {
  for (const input of ["{}", "{", "x".repeat(9000)]) {
    const r = spawnSync(process.execPath, [hook], {
      input,
      encoding: "utf8",
      timeout: 1000,
    });
    assert.equal(r.status, 2);
    assert.equal(r.stdout, "");
    assert.match(r.stderr, /no pass/);
  }
});
test("real stdin JSON accepts escaped quotes as data", () => {
  const r = spawnSync(process.execPath, [hook], {
    input: JSON.stringify({
      tool_name: "Bash",
      tool_input: { command: 'printf "lab-ok"' },
    }),
    encoding: "utf8",
  });
  assert.equal(r.status, 0);
  assert.equal(
    JSON.parse(r.stdout).hookSpecificOutput.permissionDecision,
    "deny",
  );
});
test("harness timeout and crash are not green", () => {
  const timeout = spawnSync(
    process.execPath,
    ["-e", "setTimeout(()=>{},10000)"],
    { timeout: 40 },
  );
  assert.equal(timeout.error?.code, "ETIMEDOUT");
  const crash = spawnSync(process.execPath, ["-e", "process.exit(3)"]);
  assert.equal(crash.status, 3);
});
