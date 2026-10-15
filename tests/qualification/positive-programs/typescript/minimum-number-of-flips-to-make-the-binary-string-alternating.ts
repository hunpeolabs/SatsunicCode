// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ bits })=>{
        const n = bits.length;
        if (!n) return 0;
        let zero = 0, one = 0, best = n;
        for(let i = 0; i < 2 * n; i++){
            const bit = Number(bits[i % n]);
            zero += bit !== i % 2 ? 1 : 0;
            one += bit === i % 2 ? 1 : 0;
            if (i >= n) {
                const old = Number(bits[(i - n) % n]);
                zero -= old !== (i - n) % 2 ? 1 : 0;
                one -= old === (i - n) % 2 ? 1 : 0;
            }
            if (i >= n - 1) best = Math.min(best, zero, one);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
