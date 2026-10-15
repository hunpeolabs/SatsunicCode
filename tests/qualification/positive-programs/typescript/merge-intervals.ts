// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
function mergeSweep(intervals, adjacent = false) {
    const ordered = intervals.map((i)=>[
            ...i
        ]).sort((a, b)=>a[0] - b[0] || a[1] - b[1]), result = [];
    for (const current of ordered){
        const previous = result.at(-1);
        if (previous && current[0] <= previous[1] + (adjacent ? 1 : 0)) previous[1] = Math.max(previous[1], current[1]);
        else result.push(current);
    }
    return result;
}

const implementation = ({ intervals })=>mergeSweep(intervals);
export function solve(data: unknown): unknown { return implementation(data); }
