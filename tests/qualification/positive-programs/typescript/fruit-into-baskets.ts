// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ fruits })=>{
        const counts = new Map();
        let left = 0, best = 0;
        for(let right = 0; right < fruits.length; right++){
            const v = fruits[right];
            counts.set(v, (counts.get(v) ?? 0) + 1);
            while(counts.size > 2){
                const departed = fruits[left++], count = counts.get(departed) - 1;
                if (count) counts.set(departed, count);
                else counts.delete(departed);
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
