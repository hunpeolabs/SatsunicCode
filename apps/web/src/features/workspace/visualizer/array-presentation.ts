import type { Heap, TraceEvent } from "./trace";

/** Presentation only: no algorithm inference, execution or value identities. */
export function arrayPresentation(
  heap: Heap,
  object: number,
  event?: TraceEvent,
) {
  const values = Array.from(
    { length: Math.min(heap.length ?? 0, 100) },
    (_, i) => heap.entries[String(i)],
  );
  const numeric =
    values.length > 0 &&
    values.every((v) => typeof v === "number" && Number.isFinite(v));
  // Normalize before subtracting to avoid overflow with large finite magnitudes.
  const magnitude = numeric
    ? Math.max(1, ...values.map((v) => Math.abs(v as number)))
    : 1;
  const normalized = numeric
    ? values.map((v) => (v as number) / magnitude)
    : [];
  const low = Math.min(0, ...normalized),
    high = Math.max(0, ...normalized);
  const span = high - low || 1;
  const zero = -low / span;
  const compared =
    event?.kind === "compare"
      ? [
          ...new Set(
            event.accesses
              ?.filter(
                (a) => a.object === object && /^(0|[1-9]\d*)$/.test(a.key),
              )
              .map((a) => Number(a.key)) ?? [],
          ),
        ].filter((i) => i < values.length)
      : [];
  return {
    numeric,
    zero,
    compared,
    cells: values.map((value, index) => ({
      value,
      index,
      active: compared.includes(index)
        ? "compare"
        : event?.object === object &&
            event.key === String(index) &&
            ["read", "write"].includes(event.kind)
          ? event.kind
          : undefined,
      bottom: numeric ? (Math.min(0, normalized[index]!) - low) / span : 0,
      height: numeric ? Math.abs(normalized[index]!) / span : 0,
    })),
  };
}

export function consecutivePlayback(
  previous: TraceEvent | undefined,
  next: TraceEvent | undefined,
  playing: boolean,
) {
  return !!(
    playing &&
    previous &&
    next &&
    previous.runId === next.runId &&
    next.seq === previous.seq + 1
  );
}
