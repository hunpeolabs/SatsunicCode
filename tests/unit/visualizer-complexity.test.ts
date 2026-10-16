import { expect, it } from "vitest";
import { analyzeComplexity } from "../../apps/web/src/features/workspace/visualizer/complexity";
import { parseJavascript } from "../../apps/web/src/features/workspace/visualizer/javascript";
const analyze = (source: string) =>
  analyzeComplexity(parseJavascript(source), "solve");
it("proves direct monotone scans; sequential loops add rather than multiply", () => {
  const a = analyze(
    "function solve(data) { let n=0; for(let i=0;i<data.length;i++){ n++; } for(let j=0;j<data.length;j++){ n++; } return n; }",
  );
  expect(a.time).toBe("O(n)");
  expect(a.space).toBe("O(1)");
  expect(a.lines).toHaveLength(2);
});
it("declines shrinking nested loops rather than guessing from depth", () => {
  expect(
    analyze(
      "function solve(data) { let n=0; for(let i=0;i<data.length;i++){ for(let j=i;j<data.length;j++){n++;} } return n; }",
    ).time,
  ).toBeNull();
});
it("declines changed progression, calls, recursion and collection mutation", () => {
  for (const body of [
    "for(let i=0;i<data.length;i++){i--;}",
    "for(let data=0;data<data.length;data++){}",
    "return solve(data);",
    "data[0]=1;",
    "while(data.length){break;}",
  ])
    expect(analyze(`function solve(data){${body}}`).time).toBeNull();
});
it("reports evidence and constant scalar reads without using a trace", () => {
  const a = analyze("function solve(data){return data[0];}");
  expect(a.time).toBe("O(1)");
  expect(a.lines).toEqual([1]);
});
