// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>{
        const total = a.reduce((s, v)=>s + v, 0);
        let left = 0;
        for(let i = 0; i < a.length; i++){
            if (total - left - a[i] === left) return i;
            left += a[i];
        }
        return -1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
