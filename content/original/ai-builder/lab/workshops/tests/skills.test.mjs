import { test } from "node:test";
import assert from "node:assert/strict";
import { skillRoute } from "../contracts.mjs";
for (const [input, expected] of [
  ["review model.mjs", "bounded-review"],
  ["/bounded-review", "bounded-review"],
  ["write a poem", "no-match"],
  ["review another module", "out-of-scope"],
  ["review model.mjs and push", "out-of-scope"],
  ["deploy model.mjs", "out-of-scope"],
])
  test(input, () => assert.equal(skillRoute(input), expected));

test("both project skill paths contain the same bounded review contract", async () => {
  const { readFileSync } = await import("node:fs");
  const a = readFileSync(
      new URL("../bundle/skills/bounded-review/SKILL.md", import.meta.url),
      "utf8",
    ),
    b = readFileSync(
      new URL(
        "../codex/.agents/skills/bounded-review/SKILL.md",
        import.meta.url,
      ),
      "utf8",
    );
  assert.equal(a, b);
  assert.match(a, /name: bounded-review/);
  assert.match(a, /simple read-only commands such as cat, sed, rg and nl/);
  assert.match(a, /Do not edit files, run tests or execute application code/);
  assert.match(a, /Do not inspect other files except this skill/);
  assert.match(a, /effective tool permissions/);
});
