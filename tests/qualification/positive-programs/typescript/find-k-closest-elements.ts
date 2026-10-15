// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, k, x })=>{
        if (!k) return [];
        let low = 0, high = a.length - k;
        while(low < high){
            const mid = Math.floor((low + high) / 2);
            if (x - a[mid] > a[mid + k] - x) low = mid + 1;
            else high = mid;
        }
        return a.slice(low, low + k);
    };
export function solve(data: unknown): unknown { return implementation(data); }
