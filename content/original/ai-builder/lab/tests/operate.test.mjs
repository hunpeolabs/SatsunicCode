import test from "node:test";
import assert from "node:assert/strict";
import { summarizeEvents } from "../model.mjs";

test("12: preserve unknown outcomes; errors/total for supplied sample", () => {
  assert.deepEqual(
    summarizeEvents([
      { result: "ok" },
      { result: "error" },
      { result: "timeout" },
      { result: "ok" },
    ]),
    { total: 4, ok: 2, errors: 1, unknown: 1, errorRate: 0.25 },
  );
});
test("12: no observations is unknown rate, not a zero error rate", () => {
  assert.deepEqual(summarizeEvents([]), {
    total: 0,
    ok: 0,
    errors: 0,
    unknown: 0,
    errorRate: null,
  });
});
test("12: summary never carries ticket content or email", () => {
  const summary = summarizeEvents([
    {
      result: "ok",
      title: "Private demo title",
      email: "synthetic@example.invalid",
    },
  ]);
  assert.deepEqual(Object.keys(summary).sort(), [
    "errorRate",
    "errors",
    "ok",
    "total",
    "unknown",
  ]);
});
