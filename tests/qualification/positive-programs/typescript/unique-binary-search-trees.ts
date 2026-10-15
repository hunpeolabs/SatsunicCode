// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
function catalanDp(n) {
    const counts = Array(n + 1).fill(0n);
    counts[0] = 1n;
    for(let i = 1; i <= n; i++)for(let left = 0; left < i; left++)counts[i] += counts[left] * counts[i - left - 1];
    return String(counts[n]);
}

const implementation = (d)=>catalanDp(d.n);
export function solve(data: unknown): unknown { return implementation(data); }
