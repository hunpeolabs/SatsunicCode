"use strict";
const { performance } = require("node:perf_hooks");
const monotonic = () => Number(process.hrtime.bigint()) / 1e6;
function validHostClock(c) {
  return (
    !!c &&
    !Array.isArray(c) &&
    Object.keys(c).sort().join() === "afterMs,beforeMs,clock" &&
    c.clock === "NODE_HRTIME_SAME_HOST_ONLY" &&
    Number.isFinite(c.beforeMs) &&
    c.beforeMs >= 0 &&
    Number.isFinite(c.afterMs) &&
    c.afterMs >= c.beforeMs
  );
}
function captureHostAnchor(now = () => performance.now(), hr = monotonic) {
  const beforeMs = hr(),
    start = now(),
    afterMs = hr();
  const hostClock = { clock: "NODE_HRTIME_SAME_HOST_ONLY", beforeMs, afterMs };
  if (!Number.isFinite(start) || !validHostClock(hostClock))
    throw Error("INVALID_HOST_CLOCK");
  return { start, hostClock };
}
module.exports = { captureHostAnchor, validHostClock };
