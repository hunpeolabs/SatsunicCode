// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ value })=>{
        const dp = Array(value + 1).fill(Infinity);
        dp[0] = 0;
        for(let sum = 1; sum <= value; sum++)for(let root = 1; root * root <= sum; root++)dp[sum] = Math.min(dp[sum], dp[sum - root * root] + 1);
        return dp[value];
    };
export function solve(data) { return implementation(data); }
