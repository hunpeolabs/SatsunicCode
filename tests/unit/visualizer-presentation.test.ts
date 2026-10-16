import { describe, expect, it } from "vitest";
import {
  arrayPresentation,
  consecutivePlayback,
} from "../../apps/web/src/features/workspace/visualizer/array-presentation";
import { interpret } from "../../apps/web/src/features/workspace/visualizer/interpreter";
import { replay } from "../../apps/web/src/features/workspace/visualizer/replay";
import type {
  Heap,
  TraceEvent,
  Value,
} from "../../apps/web/src/features/workspace/visualizer/trace";
const heap = (values: Value[]): Heap => ({
  kind: "array",
  length: values.length,
  entries: Object.fromEntries(values.map((v, i) => [String(i), v])),
});
const event = (seq = 1, runId = "owned"): TraceEvent => ({
  seq,
  runId,
  kind: "line",
  frame: 1,
  location: { line: 1, column: 0 },
  detail: "",
  deltas: [],
});
describe("recorded array presentation", () => {
  it("keeps negative values below zero and positives above zero", () => {
    const m = arrayPresentation(heap([-5, 0, 10]), 1);
    expect(m.zero).toBeCloseTo(1 / 3);
    expect(m.cells[0]!.bottom).toBe(0);
    expect(m.cells[0]!.height).toBeCloseTo(1 / 3);
    expect(m.cells[1]!.height).toBe(0);
    expect(m.cells[2]!.bottom).toBeCloseTo(1 / 3);
    expect(m.cells[2]!.height).toBeCloseTo(2 / 3);
  });
  it("normalizes extreme finite values without overflow", () => {
    const m = arrayPresentation(heap([-1e308, 1e308]), 1);
    expect(m.zero).toBe(0.5);
    expect(m.cells.map((c) => c.height)).toEqual([0.5, 0.5]);
    expect(
      arrayPresentation(heap([0, 0]), 1).cells.map((c) => c.height),
    ).toEqual([0, 0]);
  });
  it("does not invent numeric bars for mixed or sparse values", () => {
    expect(arrayPresentation(heap([1, "hello"]), 1).numeric).toBe(false);
    expect(
      arrayPresentation({ kind: "array", length: 3, entries: { "0": 1 } }, 1)
        .numeric,
    ).toBe(false);
    expect(arrayPresentation(heap([]), 1).numeric).toBe(false);
  });
  it("highlights only recorded comparison operands for this object", () => {
    const e = {
      ...event(),
      kind: "compare" as const,
      accesses: [
        { object: 1, key: "0" },
        { object: 2, key: "1" },
        { object: 1, key: "length" },
        { object: 1, key: "0" },
      ],
    };
    expect(arrayPresentation(heap([3, 7]), 1, e).compared).toEqual([0]);
    expect(
      arrayPresentation(heap([3, 7]), 1, { ...e, kind: "line" }).compared,
    ).toEqual([]);
  });
  it("retains the 100-cell bound and does not highlight undisplayed accesses", () => {
    const m = arrayPresentation(
      heap(Array.from({ length: 120 }, (_, i) => i)),
      1,
      { ...event(), kind: "compare", accesses: [{ object: 1, key: "110" }] },
    );
    expect(m.cells).toHaveLength(100);
    expect(m.compared).toEqual([]);
  });
  it("uses actual writes and comparisons from the interpreter", () => {
    const trace = interpret({
      source: "function solve(a){a[0]=-4;return a[0]<a[1];}",
      input: [3, 7],
      entry: "solve",
      language: "javascript",
      runId: "owned",
      revision: "1",
      inputId: "owned-input",
    });
    expect(trace.outcome).toBe("ready");
    const write = trace.events.find((e) => e.kind === "write")!;
    const state = replay(trace, write.seq);
    const m = arrayPresentation(
      state.heap[String(write.object)]!,
      write.object!,
      write,
    );
    expect(m.cells[0]).toMatchObject({ value: -4, active: "write" });
    const compare = trace.events.find((e) => e.kind === "compare")!;
    expect(
      arrayPresentation(
        replay(trace, compare.seq).heap[String(write.object)]!,
        write.object!,
        compare,
      ).compared,
    ).toEqual([0, 1]);
  });
  it("animates only adjacent forward playback within one run", () => {
    expect(consecutivePlayback(event(1), event(2), true)).toBe(true);
    for (const [from, to, playing] of [
      [1, 1, true],
      [3, 2, true],
      [1, 4, true],
      [1, 2, false],
    ] as const)
      expect(consecutivePlayback(event(from), event(to), playing)).toBe(false);
    expect(consecutivePlayback(event(1), event(2, "new-run"), true)).toBe(
      false,
    );
    expect(consecutivePlayback(undefined, event(), true)).toBe(false);
  });
});
