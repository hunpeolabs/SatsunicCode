// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ prices })=>prices.slice(1).reduce((profit, p, i)=>profit + Math.max(0, p - prices[i]), 0);
export function solve(data: unknown): unknown { return implementation(data); }
