// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ length, cuts })=>{
        const points = [
            0,
            ...cuts,
            length
        ].sort((a, b)=>a - b), n = points.length, dp = Array.from({
            length: n
        }, ()=>Array(n).fill(0));
        for(let width = 2; width < n; width++)for(let left = 0; left + width < n; left++){
            const right = left + width;
            let best = Infinity;
            for(let first = left + 1; first < right; first++)best = Math.min(best, dp[left][first] + dp[first][right]);
            dp[left][right] = points[right] - points[left] + best;
        }
        return dp[0][n - 1];
    };
export function solve(data: unknown): unknown { return implementation(data); }
