// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const out = Array(values.length);
        let low = 0, high = values.length - 1;
        for(let write = high; write >= 0; write--){
            if (Math.abs(values[low]) > Math.abs(values[high])) out[write] = values[low++] ** 2;
            else out[write] = values[high--] ** 2;
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
