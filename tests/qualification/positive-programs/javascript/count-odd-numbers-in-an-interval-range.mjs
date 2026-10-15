// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ low, high })=>Math.floor((high + 1) / 2) - Math.floor(low / 2);
export function solve(data) { return implementation(data); }
