// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function frequencies(s) {
    const map = new Map();
    for (const c of s)map.set(c, (map.get(c) ?? 0) + 1);
    return [
        ...map.values()
    ];
}

function uniqueFrequency(s) {
    let allowed = Infinity, deletions = 0;
    for (const count of frequencies(s).sort((a, b)=>b - a)){
        const kept = Math.max(0, Math.min(count, allowed));
        deletions += count - kept;
        allowed = kept - 1;
    }
    return deletions;
}

const implementation = (d)=>uniqueFrequency(d.s);
export function solve(data: unknown): unknown { return implementation(data); }
