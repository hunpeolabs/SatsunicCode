// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ words })=>words.map((word, i)=>word[i] === "0" ? "1" : "0").join("");
export function solve(data: unknown): unknown { return implementation(data); }
