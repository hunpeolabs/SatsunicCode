// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
const modulo = (value)=>Number(value % 1_000_000_007n);

const implementation = ({ low, high, zero, one })=>{
        const dp = Array(high + 1).fill(0n);
        dp[0] = 1n;
        for(let length = 1; length <= high; length++){
            if (length >= zero) dp[length] = dp[length] + dp[length - zero];
            if (length >= one) dp[length] = dp[length] + dp[length - one];
        }
        return modulo(dp.reduce((sum, count, i)=>sum + (i >= low ? count : 0n), 0n));
    };
export function solve(data: unknown): unknown { return implementation(data); }
