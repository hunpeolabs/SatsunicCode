// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.


const implementation = (d)=>{
        const out = [];
        for(let i = 0; i < d.n; i++)out.push(d.values[i], d.values[d.n + i]);
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
