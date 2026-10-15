// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, k })=>{
        const counts = new Map();
        let left = 0, most = 0, best = 0;
        for(let right = 0; right < text.length; right++){
            const c = text[right], count = (counts.get(c) ?? 0) + 1;
            counts.set(c, count);
            most = Math.max(most, count);
            while(right - left + 1 - most > k){
                const departed = text[left++];
                counts.set(departed, counts.get(departed) - 1);
            }
            best = Math.max(best, right - left + 1);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
