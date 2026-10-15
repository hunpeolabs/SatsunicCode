// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        const last = new Map();
        let left = 0, best = 0;
        for(let i = 0; i < text.length; i++){
            left = Math.max(left, (last.get(text[i]) ?? -1) + 1);
            last.set(text[i], i);
            best = Math.max(best, i - left + 1);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
