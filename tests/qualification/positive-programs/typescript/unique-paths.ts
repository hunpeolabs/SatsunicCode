// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ rows, columns })=>{
        const dp = Array(columns).fill(1n);
        for(let r = 1; r < rows; r++)for(let c = 1; c < columns; c++)dp[c] = dp[c] + dp[c - 1];
        return dp.at(-1).toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
