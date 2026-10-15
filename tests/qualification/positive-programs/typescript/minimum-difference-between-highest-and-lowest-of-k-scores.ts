// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ scores, k })=>{
        const a = scores.slice().sort((a, b)=>a - b);
        let best = Infinity;
        for(let i = 0; i + k <= a.length; i++)best = Math.min(best, a[i + k - 1] - a[i]);
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
