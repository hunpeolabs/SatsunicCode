// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b, text })=>{
        if (a.length + b.length !== text.length) return false;
        const dp = Array(b.length + 1).fill(false);
        dp[0] = true;
        for(let i = 0; i <= a.length; i++)for(let j = 0; j <= b.length; j++)if (i || j) dp[j] = i > 0 && dp[j] && a[i - 1] === text[i + j - 1] || j > 0 && dp[j - 1] && b[j - 1] === text[i + j - 1];
        return dp[b.length];
    };
export function solve(data: unknown): unknown { return implementation(data); }
