// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ coins })=>{
        let low = 0, high = 44721;
        while(low < high){
            const middle = Math.ceil((low + high) / 2);
            if (middle * (middle + 1) / 2 <= coins) low = middle;
            else high = middle - 1;
        }
        return low;
    };
export function solve(data: unknown): unknown { return implementation(data); }
