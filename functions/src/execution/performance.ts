/** Durations only: never collect source, input, owner, provider ID or diagnostics here. */
export const EXECUTION_PHASES = ["admission", "queue", "claim", "dispatch", "providerCreate", "providerStart", "compile", "execution", "grade", "persist", "delivery", "cleanup"] as const;
export type ExecutionPhase = typeof EXECUTION_PHASES[number];
export type TimingSample = Readonly<{ durationMs: number; succeeded: boolean }>;
const MAX_DURATION_MS = 86_400_000;
function duration(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > MAX_DURATION_MS) throw Error("INVALID_EXECUTION_DURATION");
  return value;
}
/** One process's monotonic clock only; do not supply UTC timestamps from multiple hosts. */
export function createExecutionTimer(clock: () => number = () => performance.now()) {
  const start = clock();
  if (!Number.isFinite(start) || start < 0) throw Error("INVALID_EXECUTION_CLOCK");
  let last = start, finished = false;
  const phases: Partial<Record<ExecutionPhase, number>> = {};
  const active = new Set<ExecutionPhase>();
  function now() {
    const value = clock();
    if (!Number.isFinite(value) || value < last) throw Error("INVALID_EXECUTION_CLOCK");
    duration(value - start); last = value; return value;
  }
  return Object.freeze({
    begin(phase: ExecutionPhase) {
      if (finished || !EXECUTION_PHASES.includes(phase) || phases[phase] !== undefined) throw Error("INVALID_EXECUTION_PHASE");
      // Reserve the phase synchronously so concurrent begin calls cannot create duplicate records.
      const at = now(); phases[phase] = 0; active.add(phase); let ended = false;
      return () => {
        if (finished || ended) throw Error("EXECUTION_PHASE_ALREADY_FINISHED");
        const elapsed = duration(now() - at); ended = true; active.delete(phase); phases[phase] = elapsed; return elapsed;
      };
    },
    finish() {
      if (finished) throw Error("EXECUTION_TIMER_ALREADY_FINISHED");
      if (active.size) throw Error("EXECUTION_PHASE_STILL_RUNNING");
      const totalMs = duration(now() - start); finished = true;
      return Object.freeze({ totalMs, totalSeconds: totalMs / 1000, phasesMs: Object.freeze({ ...phases }) });
    },
  });
}
/** Nearest-rank percentiles. Never silently drop timeout/error samples to manufacture an SLO pass. */
export function summarizeExecutionTimings(samples: readonly TimingSample[]) {
  if (!Array.isArray(samples) || samples.length < 1 || samples.length > 100_000) throw Error("INVALID_TIMING_SAMPLES");
  const values = samples.map(sample => {
    if (typeof sample.succeeded !== "boolean") throw Error("INVALID_TIMING_SAMPLES");
    return duration(sample.durationMs);
  }).sort((a, b) => a - b);
  const failed = samples.filter(s => !s.succeeded).length;
  const percentile = (p: number) => values[Math.ceil(values.length * p) - 1]!;
  return Object.freeze({ count: values.length, failed, p50Ms: percentile(.50), p95Ms: percentile(.95),
    p99Ms: percentile(.99), maxMs: values[values.length - 1]!,
    percentileEvidence: values.length >= 100 ? "SAMPLED" as const : "SMALL_SAMPLE" as const,
    allSucceeded: failed === 0 });
}
