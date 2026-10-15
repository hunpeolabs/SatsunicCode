// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
const modulo = (value)=>Number(value % 1_000_000_007n);

const implementation = ({ n })=>{
        let count = 1n;
        for(let i = 1; i <= n; i++)count *= BigInt(i) * BigInt(2 * i - 1);
        return modulo(count);
    };
export function solve(data: unknown): unknown { return implementation(data); }
