// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, x })=>{
        const wanted = values.reduce((s, v)=>s + v, 0) - x;
        if (wanted < 0) return -1;
        let left = 0, sum = 0, best = wanted === 0 ? 0 : -1;
        for(let right = 0; right < values.length; right++){
            sum += values[right];
            while(sum > wanted)sum -= values[left++];
            if (sum === wanted) best = Math.max(best, right - left + 1);
        }
        return best < 0 ? -1 : values.length - best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
