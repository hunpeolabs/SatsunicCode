// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function twoCities(costs) {
    const order = [
        ...costs
    ].sort((a, b)=>a[0] - a[1] - (b[0] - b[1])), half = order.length / 2;
    return order.reduce((s, p, i)=>s + p[i < half ? 0 : 1], 0);
}

const implementation = (d)=>twoCities(d.costs);
export function solve(data: unknown): unknown { return implementation(data); }
