// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const padded = [
            1,
            ...values,
            1
        ], n = padded.length, dp = Array.from({
            length: n
        }, ()=>Array(n).fill(0));
        for(let width = 2; width < n; width++)for(let left = 0; left + width < n; left++){
            const right = left + width;
            for(let last = left + 1; last < right; last++)dp[left][right] = Math.max(dp[left][right], dp[left][last] + dp[last][right] + padded[left] * padded[last] * padded[right]);
        }
        return dp[0][n - 1];
    };
export function solve(data: unknown): unknown { return implementation(data); }
