// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
const MOD = 1000000007n;

const implementation = ({ words, target })=>{
        const width = words[0]?.length ?? 0, counts = Array.from({
            length: width
        }, ()=>Array(26).fill(0));
        for (const word of words)for(let c = 0; c < width; c++)counts[c][word.charCodeAt(c) - 97] = counts[c][word.charCodeAt(c) - 97] + 1;
        const dp = Array(target.length + 1).fill(0n);
        dp[0] = 1n;
        for(let column = 0; column < width; column++)for(let t = target.length; t >= 1; t--)dp[t] = (dp[t] + dp[t - 1] * BigInt(counts[column][target.charCodeAt(t - 1) - 97])) % MOD;
        return Number(dp[target.length]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
