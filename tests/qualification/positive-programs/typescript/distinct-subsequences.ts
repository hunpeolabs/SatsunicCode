// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ source, target })=>{
        const dp = Array(target.length + 1).fill(0n);
        dp[0] = 1n;
        for (const c of source)for(let j = target.length; j >= 1; j--)if (c === target[j - 1]) dp[j] = dp[j] + dp[j - 1];
        return dp[target.length].toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
