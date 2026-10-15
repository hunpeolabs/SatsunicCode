// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ matrix })=>{
        const columns = matrix[0]?.length ?? 0, dp = Array(columns + 1).fill(0);
        let best = 0;
        for (const row of matrix){
            let diagonal = 0;
            for(let c = 1; c <= columns; c++){
                const above = dp[c];
                dp[c] = row[c - 1] ? 1 + Math.min(above, dp[c - 1], diagonal) : 0;
                best = Math.max(best, dp[c]);
                diagonal = above;
            }
        }
        return best * best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
