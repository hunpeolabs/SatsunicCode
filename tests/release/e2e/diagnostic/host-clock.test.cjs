const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { captureHostAnchor, validHostClock } = require("./host-clock.cjs");
test("host clock brackets relative origin without pretending browser clocks match", () => {
  let n = 100;
  const a = captureHostAnchor(
    () => 7,
    () => n++,
  );
  assert.equal(a.start, 7);
  assert.deepEqual(a.hostClock, {
    clock: "NODE_HRTIME_SAME_HOST_ONLY",
    beforeMs: 100,
    afterMs: 101,
  });
  assert(validHostClock(a.hostClock));
});
for (const change of [
  (c) => (c.beforeMs = -1),
  (c) => (c.afterMs = 0),
  (c) => (c.clock = "WALL_CLOCK"),
  (c) => (c.secret = "PRIVATE"),
  (c) => (c.beforeMs = NaN),
])
  test("clock rejects malformed anchor " + change.toString(), () => {
    const c = { clock: "NODE_HRTIME_SAME_HOST_ONLY", beforeMs: 1, afterMs: 2 };
    change(c);
    assert.equal(validHostClock(c), false);
  });
test("reversed sampled clock fails closed", () => {
  let n = 2;
  assert.throws(
    () =>
      captureHostAnchor(
        () => 0,
        () => n--,
      ),
    /INVALID_HOST_CLOCK/,
  );
});
