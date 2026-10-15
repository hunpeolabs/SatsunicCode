// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ stones })=>{
        const total = stones.reduce((a, b)=>a + b, 0), half = Math.floor(total / 2), dp = Array(half + 1).fill(false);
        dp[0] = true;
        for (const stone of stones)for(let s = half; s >= stone; s--)dp[s] = dp[s] || dp[s - stone];
        for(let s = half; s >= 0; s--)if (dp[s]) return total - 2 * s;
        return total;
    };
export function solve(data: unknown): unknown { return implementation(data); }
