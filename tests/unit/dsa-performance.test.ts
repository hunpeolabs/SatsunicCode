import { describe, expect, it } from "vitest";
import { createExecutionTimer, summarizeExecutionTimings } from "../../functions/src/execution/performance";

describe("Execution duration evidence", () => {
  it("records fractional milliseconds and seconds using one monotonic clock", () => {
    let now = 7;
    const timer = createExecutionTimer(() => now), end = timer.begin("execution");
    now = 132.5; expect(end()).toBe(125.5); now = 1257;
    expect(timer.finish()).toEqual({ totalMs: 1250, totalSeconds: 1.25, phasesMs: { execution: 125.5 } });
    expect(() => timer.finish()).toThrow(); expect(() => timer.begin("grade")).toThrow();
  });
  it("rejects duplicate phases and double completion", () => {
    const timer = createExecutionTimer(() => 1), end = timer.begin("admission");
    expect(() => timer.begin("admission")).toThrow();
    expect(() => timer.finish()).toThrow("EXECUTION_PHASE_STILL_RUNNING");
    end(); expect(() => end()).toThrow();
  });
  it("rejects a backwards clock or invalid duration", () => {
    let now = 10; const timer = createExecutionTimer(() => now);
    now = 9; expect(() => timer.finish()).toThrow("INVALID_EXECUTION_CLOCK");
    for (const value of [-1, NaN, Infinity]) expect(() => createExecutionTimer(() => value)).toThrow();
    for (const value of [-1, NaN, Infinity, 86400001])
      expect(() => summarizeExecutionTimings([{ durationMs: value, succeeded: true }])).toThrow();
  });
  it("retains failed durations and does not hide them from percentile evidence", () => {
    const samples = Array.from({ length: 100 }, (_, i) => ({ durationMs: i + 1, succeeded: i < 99 }));
    const result = summarizeExecutionTimings(samples);
    expect(result).toEqual({ count: 100, failed: 1, p50Ms: 50, p95Ms: 95, p99Ms: 99,
      maxMs: 100, percentileEvidence: "SAMPLED", allSucceeded: false });
    expect(samples[0]?.durationMs).toBe(1);
  });
  it("labels a single provider smoke as small sample", () => {
    expect(summarizeExecutionTimings([{ durationMs: 4329, succeeded: true }]))
      .toMatchObject({ count: 1, percentileEvidence: "SMALL_SAMPLE" });
    expect(() => summarizeExecutionTimings([])).toThrow();
  });
});
