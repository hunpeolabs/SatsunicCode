// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ questions })=>{
        const dp = Array(questions.length + 1).fill(0);
        for(let i = questions.length - 1; i >= 0; i--){
            const [points, skip] = questions[i];
            dp[i] = Math.max(dp[i + 1], points + (dp[i + skip + 1] ?? 0));
        }
        return dp[0];
    };
export function solve(data: unknown): unknown { return implementation(data); }
