// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
const MOD = 1000000007n;

const implementation = ({ songs, length, cooldown })=>{
        let previous = Array(songs + 1).fill(0n);
        previous[0] = 1n;
        for(let step = 0; step < length; step++){
            const next = Array(songs + 1).fill(0n);
            for(let used = 0; used <= songs; used++){
                if (used < songs) next[used + 1] = (next[used + 1] + previous[used] * BigInt(songs - used)) % MOD;
                if (used > cooldown) next[used] = (next[used] + previous[used] * BigInt(used - cooldown)) % MOD;
            }
            previous = next;
        }
        return Number(previous[songs]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
