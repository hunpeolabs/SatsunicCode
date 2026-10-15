// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ piles, k })=>{
        let dp = Array(k + 1).fill(-Infinity);
        dp[0] = 0;
        for (const pile of piles){
            const prefix = [
                0
            ];
            for (const value of pile)prefix.push(prefix.at(-1) + value);
            const next = Array(k + 1).fill(-Infinity);
            for(let used = 0; used <= k; used++)if (dp[used] !== -Infinity) for(let take = 0; take < prefix.length && used + take <= k; take++)next[used + take] = Math.max(next[used + take], dp[used] + prefix[take]);
            dp = next;
        }
        return dp[k];
    };
export function solve(data: unknown): unknown { return implementation(data); }
