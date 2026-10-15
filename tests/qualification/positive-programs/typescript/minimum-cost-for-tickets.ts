// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ days, costs })=>{
        const last = days[days.length - 1] ?? 0, travel = new Set(days), dp = Array(last + 1).fill(0);
        for(let day = 1; day <= last; day++)dp[day] = travel.has(day) ? Math.min(dp[day - 1] + costs[0], dp[Math.max(0, day - 7)] + costs[1], dp[Math.max(0, day - 30)] + costs[2]) : dp[day - 1];
        return dp[last];
    };
export function solve(data: unknown): unknown { return implementation(data); }
