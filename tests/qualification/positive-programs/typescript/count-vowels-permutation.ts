// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
const MOD = 1000000007n;

const implementation = ({ length })=>{
        if (!length) return 1;
        let a = 1n, e = 1n, i = 1n, o = 1n, u = 1n;
        for(let step = 1; step < length; step++)[a, e, i, o, u] = [
            (e + i + u) % MOD,
            (a + i) % MOD,
            (e + o) % MOD,
            i % MOD,
            (i + o) % MOD
        ];
        return Number((a + e + i + o + u) % MOD);
    };
export function solve(data: unknown): unknown { return implementation(data); }
