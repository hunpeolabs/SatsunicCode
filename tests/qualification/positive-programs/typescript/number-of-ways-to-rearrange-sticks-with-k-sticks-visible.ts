// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
const MOD = 1000000007n;

const implementation = ({ n, k })=>{
        let previous = Array(k + 1).fill(0n);
        previous[0] = 1n;
        for(let size = 1; size <= n; size++){
            const next = Array(k + 1).fill(0n);
            for(let visible = 1; visible <= Math.min(size, k); visible++)next[visible] = (previous[visible - 1] + BigInt(size - 1) * previous[visible]) % MOD;
            previous = next;
        }
        return Number(previous[k]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
