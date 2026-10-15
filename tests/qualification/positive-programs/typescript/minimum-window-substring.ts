// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, pattern })=>{
        if (!pattern) return "";
        const needed = new Map();
        for (const c of pattern)needed.set(c, (needed.get(c) ?? 0) + 1);
        let missing = pattern.length, left = 0, bestStart = 0, bestLength = Infinity;
        for(let right = 0; right < text.length; right++){
            const c = text[right], count = needed.get(c) ?? 0;
            if (count > 0) missing--;
            needed.set(c, count - 1);
            while(!missing){
                if (right - left + 1 < bestLength) {
                    bestLength = right - left + 1;
                    bestStart = left;
                }
                const departed = text[left++], next = (needed.get(departed) ?? 0) + 1;
                needed.set(departed, next);
                if (next > 0) missing++;
            }
        }
        return bestLength === Infinity ? "" : text.slice(bestStart, bestStart + bestLength);
    };
export function solve(data: unknown): unknown { return implementation(data); }
