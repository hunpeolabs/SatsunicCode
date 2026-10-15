// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ obstacles })=>{
        const columns = obstacles[0].length, dp = Array(columns).fill(0n);
        dp[0] = 1n;
        for (const row of obstacles)for(let c = 0; c < columns; c++)if (row[c] === 1) dp[c] = 0n;
        else if (c) dp[c] = dp[c] + dp[c - 1];
        return dp.at(-1).toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
