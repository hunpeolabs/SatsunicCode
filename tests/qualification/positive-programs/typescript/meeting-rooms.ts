// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ intervals })=>{
        const ordered = [
            ...intervals
        ].sort((a, b)=>a[0] - b[0]);
        return ordered.every((range, i)=>i === 0 || range[0] >= ordered[i - 1][1]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
