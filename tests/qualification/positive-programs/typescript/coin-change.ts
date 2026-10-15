// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ coins, amount })=>{
        const dp = Array(amount + 1).fill(Infinity);
        dp[0] = 0;
        for(let sum = 1; sum <= amount; sum++)for (const coin of coins)if (coin <= sum) dp[sum] = Math.min(dp[sum], dp[sum - coin] + 1);
        return Number.isFinite(dp[amount]) ? dp[amount] : -1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
