// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, remove })=>{
        const out = [];
        for (const v of a)if (v !== remove) out.push(v);
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
