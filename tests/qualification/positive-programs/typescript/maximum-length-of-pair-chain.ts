// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function chain(pairs, touch = false) {
    let end = -Infinity, length = 0;
    for (const [a, b] of [
        ...pairs
    ].sort((x, y)=>x[1] - y[1] || x[0] - y[0]))if (touch ? a >= end : a > end) {
        end = b;
        length++;
    }
    return length;
}

const implementation = (d)=>chain(d.pairs);
export function solve(data: unknown): unknown { return implementation(data); }
