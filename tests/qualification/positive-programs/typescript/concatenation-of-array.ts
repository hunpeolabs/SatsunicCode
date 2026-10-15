// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>Array.from({
            length: a.length * 2
        }, (_, i)=>a[i % a.length]);
export function solve(data: unknown): unknown { return implementation(data); }
