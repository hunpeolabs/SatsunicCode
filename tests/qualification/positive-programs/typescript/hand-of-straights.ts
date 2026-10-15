// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function straights(a, g) {
    if (a.length % g) return false;
    const count = new Map();
    for (const v of a)count.set(v, (count.get(v) ?? 0) + 1);
    for (const v of [
        ...count.keys()
    ].sort((a, b)=>a - b))while(count.get(v) > 0)for(let x = v; x < v + g; x++){
        if (!count.get(x)) return false;
        count.set(x, count.get(x) - 1);
    }
    return true;
}

const implementation = (d)=>straights(d.hand, d.groupSize);
export function solve(data: unknown): unknown { return implementation(data); }
