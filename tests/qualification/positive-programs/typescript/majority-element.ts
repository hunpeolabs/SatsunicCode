// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>{
        let candidate = 0, count = 0;
        for (const v of a){
            if (count === 0) candidate = v;
            count += v === candidate ? 1 : -1;
        }
        return a.filter((v)=>v === candidate).length > a.length / 2 ? candidate : null;
    };
export function solve(data: unknown): unknown { return implementation(data); }
