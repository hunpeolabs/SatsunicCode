// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const out = [];
        for (const v of values)if (out.length < 2 || out[out.length - 2] !== v) out.push(v);
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
