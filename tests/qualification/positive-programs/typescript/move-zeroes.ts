// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const out = Array(values.length).fill(0);
        let write = 0;
        for (const n of values)if (n !== 0) out[write++] = n;
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
