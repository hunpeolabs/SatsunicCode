// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.


const implementation = (d)=>{
        let missing = d.values.length;
        for(let i = 0; i < d.values.length; i++)missing ^= i ^ d.values[i];
        return missing;
    };
export function solve(data: unknown): unknown { return implementation(data); }
