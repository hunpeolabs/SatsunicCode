import { test } from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../health.mjs";
test("empty is unknown, denominator includes unknown, alert does not hide private content", () => {
  assert.deepEqual(summarize([]), {
    total: 0,
    errors: 0,
    unknown: 0,
    errorRate: null,
    alert: "INSUFFICIENT_SAMPLES",
  });
  const r = summarize([
    { result: "ok" },
    { result: "error", payload: "PRIVATE_SAMPLE" },
    { result: "unknown" },
  ]);
  assert.equal(r.errorRate, 1 / 3);
  assert.equal(r.unknown, 1);
  assert.equal(r.alert, "CHECK_UNKNOWN_OUTCOME");
  assert.ok(!JSON.stringify(r).includes("PRIVATE_SAMPLE"));
});
test("local alert threshold needs enough samples", () => {
  assert.equal(summarize(Array(20).fill({ result: "ok" })).alert, "NONE");
  assert.equal(
    summarize([
      ...Array(18).fill({ result: "ok" }),
      { result: "error" },
      { result: "error" },
    ]).alert,
    "CHECK_ERRORS",
  );
});
