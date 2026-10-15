// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
const MOD = 1000000007n;

const implementation = ({ workers, minProfit, groups, profits })=>{
        let dp = Array.from({
            length: workers + 1
        }, ()=>Array(minProfit + 1).fill(0n));
        dp[0][0] = 1n;
        for(let i = 0; i < groups.length; i++){
            const next = dp.map((row)=>[
                    ...row
                ]);
            for(let used = 0; used + groups[i] <= workers; used++)for(let p = 0; p <= minProfit; p++){
                const capped = Math.min(minProfit, p + profits[i]);
                next[used + groups[i]][capped] = (next[used + groups[i]][capped] + dp[used][p]) % MOD;
            }
            dp = next;
        }
        return Number(dp.reduce((sum, row)=>(sum + row[minProfit]) % MOD, 0n));
    };
export function solve(data: unknown): unknown { return implementation(data); }
