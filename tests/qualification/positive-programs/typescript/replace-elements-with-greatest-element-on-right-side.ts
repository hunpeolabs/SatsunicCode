// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>{
        const out = Array(a.length).fill(null);
        let max = null;
        for(let i = a.length - 1; i >= 0; i--){
            out[i] = max;
            max = max === null ? a[i] : Math.max(max, a[i]);
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
