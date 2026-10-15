export function summarize(events) {
  const total = events.length,
    errors = events.filter((x) => x.result === "error").length,
    unknown = events.filter((x) => x.result === "unknown").length;
  return {
    total,
    errors,
    unknown,
    errorRate: total ? errors / total : null,
    alert:
      unknown > 0
        ? "CHECK_UNKNOWN_OUTCOME"
        : total < 20
          ? "INSUFFICIENT_SAMPLES"
          : errors / total > 0.05
            ? "CHECK_ERRORS"
            : "NONE",
  };
}
