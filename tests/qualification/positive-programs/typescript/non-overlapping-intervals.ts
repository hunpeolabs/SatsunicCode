// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
function minRemovals(intervals, strict = false) {
    let end = -Infinity, kept = 0;
    for (const interval of [
        ...intervals
    ].sort((a, b)=>a[1] - b[1] || a[0] - b[0]))if (strict ? interval[0] > end : interval[0] >= end) {
        kept++;
        end = interval[1];
    }
    return intervals.length - kept;
}

const implementation = ({ intervals })=>minRemovals(intervals);
export function solve(data: unknown): unknown { return implementation(data); }
