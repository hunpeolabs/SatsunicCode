// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, pattern })=>{
        const dp = Array.from({
            length: text.length + 1
        }, ()=>Array(pattern.length + 1).fill(false));
        dp[0][0] = true;
        for(let j = 2; j <= pattern.length; j++)if (pattern[j - 1] === "*") dp[0][j] = dp[0][j - 2];
        for(let i = 1; i <= text.length; i++)for(let j = 1; j <= pattern.length; j++){
            const token = pattern[j - 1];
            if (token === "*") dp[i][j] = dp[i][j - 2] || (pattern[j - 2] === "." || pattern[j - 2] === text[i - 1]) && dp[i - 1][j];
            else dp[i][j] = (token === "." || token === text[i - 1]) && dp[i - 1][j - 1];
        }
        return dp[text.length][pattern.length];
    };
export function solve(data: unknown): unknown { return implementation(data); }
