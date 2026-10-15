// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
const total = (a)=>a.reduce((s, v)=>s + v, 0);

const implementation = ({ values })=>{
        const sum = total(values);
        if (sum % 2) return false;
        let reachable = 1n;
        for (const v of values)reachable |= reachable << BigInt(v);
        return (reachable >> BigInt(sum / 2) & 1n) === 1n;
    };
export function solve(data: unknown): unknown { return implementation(data); }
