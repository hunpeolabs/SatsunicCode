// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, k })=>{
        const a = values.slice().sort((a, b)=>a - b);
        let left = 0, sum = 0, best = 0;
        for(let right = 0; right < a.length; right++){
            sum += a[right];
            while(a[right] * (right - left + 1) - sum > k)sum -= a[left++];
            best = Math.max(best, right - left + 1);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
