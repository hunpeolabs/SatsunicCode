// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ small, large })=>{
        let i = 0;
        for (const c of large)if (i < small.length && small[i] === c) i++;
        return i === small.length;
    };
export function solve(data: unknown): unknown { return implementation(data); }
