// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        let low = 0, high = values.length - 1;
        while(low < high){
            let middle = Math.floor((low + high) / 2);
            if (middle % 2) middle--;
            if (values[middle] === values[middle + 1]) low = middle + 2;
            else high = middle;
        }
        return values[low];
    };
export function solve(data: unknown): unknown { return implementation(data); }
