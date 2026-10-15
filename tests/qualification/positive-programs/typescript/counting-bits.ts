// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function counting(n) {
    const dp = Array(n + 1).fill(0);
    for(let i = 1; i <= n; i++)dp[i] = dp[Math.floor(i / 2)] + i % 2;
    return dp;
}

const implementation = (d)=>counting(d.n);
export function solve(data: unknown): unknown { return implementation(data); }
