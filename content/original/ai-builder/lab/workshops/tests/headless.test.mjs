import { test } from "node:test";
import assert from "node:assert/strict";
import { consumeReview } from "../contracts.mjs";
const payload = {
  revision: "r1",
  artifactHash: "abc",
  issues: [],
  evidence: ["tests/build.test.mjs: 4 cases"],
};
const wrap = (p) => ({
  exitCode: 0,
  stdout: JSON.stringify({
    subtype: "success",
    is_error: false,
    structured_output: p,
  }),
});
test("Claude structured output and Codex event final", () => {
  assert.deepEqual(
    consumeReview("claude", wrap(payload), "r1", "abc"),
    payload,
  );
  const stdout = [
    {
      type: "item.completed",
      item: { type: "agent_message", text: JSON.stringify(payload) },
    },
    { type: "turn.completed", usage: {} },
  ]
    .map(JSON.stringify)
    .join("\n");
  assert.deepEqual(
    consumeReview("codex", { exitCode: 0, stdout }, "r1", "abc"),
    payload,
  );
});
for (const [name, value] of [
  ["missing issues", { ...payload, issues: undefined }],
  ["stale", { ...payload, revision: "r0" }],
  ["wrong artifact", { ...payload, artifactHash: "old" }],
  ["missing evidence", { ...payload, evidence: [] }],
  ["wrong evidence type", { ...payload, evidence: [1] }],
])
  test(name, () =>
    assert.throws(
      () => consumeReview("claude", wrap(value), "r1", "abc"),
      /CLAIM/,
    ),
  );
for (const execution of [
  { exitCode: 1, stdout: "{}" },
  { exitCode: 0, timedOut: true, stdout: "{}" },
  { exitCode: 0, stdout: "{" },
  { exitCode: 0, stdout: "{}" },
  {
    exitCode: 0,
    stdout: JSON.stringify({
      subtype: "error_permission_denied",
      is_error: true,
    }),
  },
])
  test("invalid execution " + JSON.stringify(execution), () =>
    assert.throws(() => consumeReview("claude", execution, "r1", "abc")),
  );
test("partial Codex output is not a completed review", () =>
  assert.throws(
    () =>
      consumeReview(
        "codex",
        {
          exitCode: 0,
          stdout: JSON.stringify({
            type: "item.completed",
            item: { type: "agent_message", text: JSON.stringify(payload) },
          }),
        },
        "r1",
        "abc",
      ),
    /ENVELOPE/,
  ));

test("oversized output is rejected before parsing", () =>
  assert.throws(
    () =>
      consumeReview(
        "claude",
        { exitCode: 0, stdout: " ".repeat(65537) },
        "r1",
        "abc",
      ),
    /EXECUTION/,
  ));
