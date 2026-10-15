// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ grid })=>{
        const dp = Array(grid[0].length).fill(Infinity);
        dp[0] = 0;
        for (const row of grid)for(let c = 0; c < row.length; c++)dp[c] = row[c] + Math.min(dp[c], c ? dp[c - 1] : Infinity);
        return dp.at(-1);
    };
export function solve(data: unknown): unknown { return implementation(data); }
