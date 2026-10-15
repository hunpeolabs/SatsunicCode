// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const dp = Array(values.length + 1).fill(false);
        dp[0] = true;
        for(let n = 2; n <= values.length; n++){
            const a = values[n - 1], b = values[n - 2];
            if (a === b && dp[n - 2]) dp[n] = true;
            if (n >= 3 && dp[n - 3]) {
                const c = values[n - 3];
                if (a === b && b === c || c + 1 === b && b + 1 === a) dp[n] = true;
            }
        }
        return dp[values.length];
    };
export function solve(data: unknown): unknown { return implementation(data); }
