// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
const bmax = (a, b)=>a > b ? a : b;

const implementation = ({ value })=>{
        const dp = Array(value + 1).fill(0n);
        for(let sum = 2; sum <= value; sum++)for(let left = 1; left < sum; left++)dp[sum] = bmax(dp[sum], bmax(BigInt(left), dp[left]) * bmax(BigInt(sum - left), dp[sum - left]));
        return dp[value].toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
