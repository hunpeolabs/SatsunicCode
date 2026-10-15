// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        const n = text.length;
        if (!n) return 0;
        const dp = Array.from({
            length: n
        }, ()=>Array(n).fill(0));
        for(let i = n - 1; i >= 0; i--){
            dp[i][i] = 1;
            for(let j = i + 1; j < n; j++)dp[i][j] = text[i] === text[j] ? 2 + (i + 1 < j ? dp[i + 1][j - 1] : 0) : Math.max(dp[i + 1][j], dp[i][j - 1]);
        }
        return dp[0][n - 1];
    };
export function solve(data: unknown): unknown { return implementation(data); }
