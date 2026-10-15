// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.


const implementation = (d)=>d.values.reduce((s, v)=>s ^ v, 0);
export function solve(data) { return implementation(data); }
