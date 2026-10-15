// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ triangle })=>{
        if (!triangle.length) return 0;
        const work = triangle[triangle.length - 1].slice();
        for(let r = triangle.length - 2; r >= 0; r--)for(let c = 0; c <= r; c++)work[c] = triangle[r][c] + Math.min(work[c], work[c + 1]);
        return work[0];
    };
export function solve(data: unknown): unknown { return implementation(data); }
