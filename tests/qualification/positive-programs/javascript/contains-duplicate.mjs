// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>new Set(a).size !== a.length;
export function solve(data) { return implementation(data); }
