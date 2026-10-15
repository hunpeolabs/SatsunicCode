// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ intervals })=>{
        let furthest = -Infinity, count = 0;
        for (const range of [
            ...intervals
        ].sort((a, b)=>a[0] - b[0] || b[1] - a[1]))if (range[1] > furthest) {
            count++;
            furthest = range[1];
        }
        return count;
    };
export function solve(data: unknown): unknown { return implementation(data); }
