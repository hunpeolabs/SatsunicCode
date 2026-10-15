// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ numbers, target })=>{
        const dp = Array(target + 1).fill(0n);
        dp[0] = 1n;
        for(let sum = 1; sum <= target; sum++)for (const v of numbers)if (v <= sum) dp[sum] = dp[sum] + dp[sum - v];
        return dp[target].toString();
    };
export function solve(data) { return implementation(data); }
