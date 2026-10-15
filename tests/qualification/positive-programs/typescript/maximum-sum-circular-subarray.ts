// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function circular(a) {
    let maxEnd = a[0], minEnd = a[0], max = maxEnd, min = minEnd, total = maxEnd;
    for(let i = 1; i < a.length; i++){
        const v = a[i];
        maxEnd = Math.max(v, maxEnd + v);
        minEnd = Math.min(v, minEnd + v);
        max = Math.max(max, maxEnd);
        min = Math.min(min, minEnd);
        total += v;
    }
    return min === total ? max : Math.max(max, total - min);
}

const implementation = (d)=>circular(d.values);
export function solve(data: unknown): unknown { return implementation(data); }
