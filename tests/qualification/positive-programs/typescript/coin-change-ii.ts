// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ coins, amount })=>{
        const dp = Array(amount + 1).fill(0n);
        dp[0] = 1n;
        for (const coin of coins)for(let sum = coin; sum <= amount; sum++)dp[sum] = dp[sum] + dp[sum - coin];
        return dp[amount].toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
