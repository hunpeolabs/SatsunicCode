// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, target })=>{
        let left = 0, sum = 0, best = Infinity;
        for(let right = 0; right < values.length; right++){
            sum += values[right];
            while(sum >= target){
                best = Math.min(best, right - left + 1);
                sum -= values[left++];
            }
        }
        return best === Infinity ? 0 : best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
