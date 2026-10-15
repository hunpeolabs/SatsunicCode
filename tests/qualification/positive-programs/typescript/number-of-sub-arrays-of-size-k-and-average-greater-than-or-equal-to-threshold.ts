// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, k, threshold })=>{
        let sum = 0, count = 0;
        for(let i = 0; i < values.length; i++){
            sum += values[i];
            if (i >= k) sum -= values[i - k];
            if (i >= k - 1 && sum >= k * threshold) count++;
        }
        return count;
    };
export function solve(data: unknown): unknown { return implementation(data); }
