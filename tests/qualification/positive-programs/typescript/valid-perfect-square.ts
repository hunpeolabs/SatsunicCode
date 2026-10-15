// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ value })=>{
        let low = 0, high = 1_000_000;
        while(low <= high){
            const middle = Math.floor((low + high) / 2), square = middle * middle;
            if (square === value) return true;
            if (square < value) low = middle + 1;
            else high = middle - 1;
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
