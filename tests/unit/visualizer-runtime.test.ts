import { describe, expect, it } from "vitest";
import { runInNewContext } from "node:vm";
import { interpret } from "../../apps/web/src/features/workspace/visualizer/interpreter";
import {
  apply,
  replay,
} from "../../apps/web/src/features/workspace/visualizer/replay";
import {
  emptyState,
  type Request,
  type State,
  type Value,
} from "../../apps/web/src/features/workspace/visualizer/trace";
import { validateTrace } from "../../apps/web/src/features/workspace/visualizer/validation";
import { fixtures } from "../fixtures/visualizer/programs";
const request = (source: string, input: unknown = []): Request => ({
  source,
  input,
  entry: "solve",
  runId: "owned-test",
  revision: "revision-1",
  language: "javascript",
  inputId: JSON.stringify(input),
});
function decode(
  v: Value | undefined,
  state: State,
  seen = new Map<number, unknown>(),
): unknown {
  if (v && typeof v === "object") {
    if ("special" in v)
      return (
        {
          undefined: undefined,
          NaN,
          Infinity,
          "-Infinity": -Infinity,
          "-0": -0,
        } as Record<string, unknown>
      )[v.special];
    if (seen.has(v.ref)) return seen.get(v.ref);
    const h = state.heap[v.ref]!;
    const out = h.kind === "array" ? new Array(h.length) : {};
    seen.set(v.ref, out);
    for (const [k, value] of Object.entries(h.entries))
      (out as Record<string, unknown>)[k] = decode(value, state, seen);
    return out;
  }
  return v;
}
function run(source: string, input: unknown = []) {
  const r = request(source, input),
    trace = interpret(r);
  validateTrace(trace, r);
  return trace;
}
describe("actual execution and replay", () => {
  it("labels unavailable array built-ins as unsupported rather than a program error", () => {
    expect(run("function solve(a){ return a.sort(); }", [2, 1]).outcome).toBe(
      "unsupported",
    );
  });
  it("maps the initial entry call past leading comments to its original declaration", () => {
    const trace = run("// heading\n\nfunction solve(a){\n return a;\n}", 7);
    expect(trace.outcome).toBe("ready");
    expect(trace.events.find((e) => e.kind === "call")?.location.line).toBe(3);
    expect(trace.events.at(-1)?.location.line).toBe(4);
  });
  it("counts record properties after duplicate-key replacement", () => {
    const trace = run("function solve(a){ return {x:1,x:2}; }", null);
    expect(trace.outcome).toBe("ready");
    expect(trace.metrics.peakCollectionSize).toBe(1);
  });
  it("bounds sparse array length before emitting a heap snapshot", () => {
    expect(
      run(`function solve(a){ return [${",".repeat(20001)}]; }`).outcome,
    ).toBe("execution limit reached");
  });
  it("requires actual array input contracts for collection-bound estimates", () => {
    const source =
      "function solve(a){ let count=0; for(let i=0;i<a.length;i++){ count++; } return count; }";
    expect(run(source, [1, 2]).estimate.time).toBe("O(n)");
    expect(run(source, { length: 2 }).estimate.time).toBeNull();
    expect(
      run(
        "function solve(a){ { const a=[]; for(let i=0;i<a.length;i++){} } return 0; }",
        [],
      ).estimate.time,
    ).toBeNull();
  });
  it("rejects method extraction rather than silently binding a receiver", () => {
    for (const source of [
      "function solve(a){ const push=a.push; return push(1); }",
      "function solve(a){ return a.push === a.push; }",
      "function solve(a){ const floor=Math.floor; return floor(1.5); }",
    ])
      expect(run(source).outcome).toBe("unsupported");
    const trace = run(
      "function solve(a){ a.push(a.pop()); return a; }",
      [1, 2],
    );
    expect(trace.outcome).toBe("ready");
    expect(
      decode(trace.result, replay(trace, trace.events.length - 1)),
    ).toEqual([1, 2]);
  });
  for (const fixture of fixtures)
    it(`matches normal JavaScript: ${fixture.name}`, () => {
      // Only immutable repository-owned fixture strings enter native VM; never user source.
      const context = { input: structuredClone(fixture.input) };
      const expected = runInNewContext(
        `${fixture.source}; solve(input)`,
        context,
        { timeout: 500 },
      );
      const trace = run(fixture.source, fixture.input);
      expect(trace.outcome, trace.message).toBe("ready");
      const state = replay(trace, trace.events.length - 1);
      expect(decode(trace.result, state)).toEqual(expected);
      const call = trace.events.findIndex((e) => e.kind === "call");
      const inputValue = Object.values(
        replay(trace, call).frames.at(-1)!.locals,
      )[0];
      expect(decode(inputValue, state)).toEqual(context.input);
      const forward = emptyState();
      trace.events.forEach((e, i) => {
        apply(forward, e.deltas);
        expect(replay(trace, i)).toEqual(forward);
      });
      for (let i = trace.events.length - 1; i >= 0; i -= 7)
        expect(replay(trace, i).frames).toBeDefined();
      expect(
        trace.events.every(
          (e) =>
            e.location.line >= 1 &&
            e.location.line <= fixture.source.split("\n").length,
        ),
      ).toBe(true);
    });
  it("records stable aliases, writes, short circuit and shadowing", () => {
    const trace = run(
      `function solve(a) { let b = a; let x = 1; { let x = 2; b[0] = x; } false && (x = 10); return a[0] + x; }`,
      [0],
    );
    expect(trace.outcome, trace.message).toBe("ready");
    expect(trace.result).toBe(3);
    const assignment = trace.events.findIndex((e) =>
      e.detail.startsWith("Set b"),
    );
    const values = Object.values(
      replay(trace, assignment).frames.at(-1)!.locals,
    );
    expect(
      values.filter((v) => v && typeof v === "object" && "ref" in v),
    ).toEqual([{ ref: 1 }, { ref: 1 }]);
    expect(trace.events.some((e) => e.kind === "write")).toBe(true);
  });
  it("supports bounded push/pop, records and console output", () => {
    const trace = run(
      `export function solve(data) { const a = []; a.push(data); a.push(7); const last = a.pop(); console.log(last); return {a: a, last: last}; }`,
      4,
    );
    expect(trace.outcome, trace.message).toBe("ready");
    expect(decode(trace.result, replay(trace, 999))).toEqual({
      a: [4],
      last: 7,
    });
    expect(replay(trace, 999).output).toEqual(["7"]);
  });
  it("preserves lexical recursion frames and return reconstruction", () => {
    const trace = run(fixtures[4]!.source, 5);
    expect(trace.metrics.maxDepth).toBe(5);
    const deepest = trace.events.findIndex(
      (_, i) => replay(trace, i).frames.length === 6,
    );
    expect(deepest).toBeGreaterThan(0);
    expect(replay(trace, deepest).frames.map((f) => f.id)).toHaveLength(6);
    expect(replay(trace, trace.events.length - 1).frames).toHaveLength(1);
    expect(replay(trace, deepest).frames).toHaveLength(6);
  });
  it("preserves holes, undefined, NaN, negative zero and order", () => {
    const trace = run(
      `function solve(a) { let i = 0; a[i++] += i++; return [a[0], i, , undefined, 0/0, -0]; }`,
      [10],
    );
    expect(trace.outcome, trace.message).toBe("ready");
    expect(decode(trace.result, replay(trace, 999))).toEqual([
      11,
      2,
      ,
      undefined,
      NaN,
      -0,
    ]);
  });
  it("rejects tampered identities and sequences", () => {
    const r = request("function solve(a) { return 1; }");
    const trace = interpret(r);
    expect(() =>
      validateTrace(
        { ...trace, request: { ...trace.request, runId: "old" } },
        r,
      ),
    ).toThrow();
    const altered = structuredClone(trace);
    altered.events[0]!.seq = 9;
    expect(() => validateTrace(altered, r)).toThrow();
  });
});
describe("limits and unsupported semantics", () => {
  for (const source of [
    "function solve(a) { while (true) {} }",
    "function solve(a) { return solve(a); }",
    "function solve(a) { const x=[]; while(true) x.push(1); }",
  ])
    it(`terminates ${source}`, () => {
      const trace = run(source);
      expect(trace.outcome).toBe("execution limit reached");
      expect(trace.partial).toBe(true);
      expect(trace.events.length).toBeLessThanOrEqual(20000);
    });
  for (const source of [
    "function solve(a) { return globalThis; }",
    "function solve(a) { return a.constructor; }",
    'function solve(a) { if(false) eval("1"); return 1; }',
    'function solve(a) { return import("x"); }',
    "function solve(a) { return (() => 1)(); }",
    "function solve(a) { const x = new Array(100); return x; }",
    'function solve(a) { return /x/.test("x"); }',
    "function solve(a) { var x=1; return x; }",
  ])
    it(`rejects before execution ${source}`, () => {
      const trace = run(source);
      expect(trace.outcome).toBe("unsupported");
      expect(trace.events).toHaveLength(0);
    });
  it("blocks computed property escapes", () => {
    expect(
      run('function solve(a) { return a["con"+"structor"]; }', []).outcome,
    ).toBe("unsupported");
  });
  it("reports syntax and runtime errors", () => {
    expect(run("function solve( {").outcome).toBe("syntax error");
    expect(run("function solve(a) { return missing; }").outcome).toBe(
      "runtime error",
    );
    expect(run("function solve(a) { const x=1; x=2; return x; }").outcome).toBe(
      "runtime error",
    );
    expect(run("function solve(a) { let x=x; return x; }").outcome).toBe(
      "runtime error",
    );
    const trace = run('function solve(a) { throw new Error("bad input"); }');
    expect(trace.outcome).toBe("runtime error");
    expect(trace.events.at(-1)?.kind).toBe("exception");
  });
  it("rejects oversized source and input and other languages", () => {
    expect(interpret(request(" ".repeat(100001))).outcome).toBe(
      "execution limit reached",
    );
    expect(
      interpret(request("function solve(a){return a;}", "x".repeat(70000)))
        .outcome,
    ).toBe("execution limit reached");
    expect(interpret({ ...request(""), language: "python" }).outcome).toBe(
      "unsupported",
    );
  });
});
it("bounds aggregate snapshots before serializing repeated long strings", () => {
  const source =
    'function solve(a) { const s="' +
    "x".repeat(15000) +
    '"; return [' +
    Array(500).fill("s").join(",") +
    "]; }";
  const trace = interpret(request(source));
  expect(trace.outcome).toBe("execution limit reached");
  expect(trace.events.length).toBeLessThan(5);
});
it("keeps error-site locals available and declines escaping closures and builtin shadowing", () => {
  const trace = run(
    'function solve(a) { const x = 42; throw new Error("stop"); }',
  );
  expect(Object.values(replay(trace, 999).frames.at(-1)!.locals)).toContain(42);
  for (const source of [
    "function solve(a){ function inner(){return a;} return inner; }",
    'function solve(Error){throw new Error("x");}',
  ]) {
    const t = run(source);
    expect(t.outcome).toBe("unsupported");
    expect(t.events).toHaveLength(0);
  }
});
it("records compared array cells and observed collection sizes", () => {
  const trace = run("function solve(a){return a[0] === a[1];}", [1, 1]);
  expect(trace.events.find((e) => e.kind === "compare")?.accesses).toEqual([
    { object: 1, key: "0" },
    { object: 1, key: "1" },
  ]);
  expect(trace.metrics.peakCollectionSize).toBe(2);
});
it("enforces UTF-8 input bounds and records actual top-level helper calls", () => {
  expect(
    interpret(
      request(
        "function solve(a){return a;}",
        Array(10).fill("漢".repeat(2500)),
      ),
    ).outcome,
  ).toBe("execution limit reached");
  const trace = run(
    "function twice(x){return x*2;} function solve(a){return twice(a);}",
    7,
  );
  expect(trace.result).toBe(14);
  expect(trace.metrics.maxDepth).toBe(2);
});
it("rejects corrupt checkpoints and forged heap references", () => {
  const r = request("function solve(a){return a[0];}", [1]);
  const trace = interpret(r);
  const changed = structuredClone(trace);
  changed.checkpoints[0]!.state.frames = [];
  expect(() => validateTrace(changed, r)).toThrow("TRACE_CHECKPOINT_STATE");
  const forged = structuredClone(trace);
  forged.events[0]!.deltas.push({
    op: "local",
    frame: 0,
    name: "x",
    value: { ref: 999999 },
  });
  expect(() => validateTrace(forged, r)).toThrow("TRACE_REFERENCE");
});
