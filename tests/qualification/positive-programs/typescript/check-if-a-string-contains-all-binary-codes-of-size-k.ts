// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ bits, k })=>{
        const count = 2 ** k;
        if (bits.length - k + 1 < count) return false;
        const masks = new Set();
        let mask = 0;
        for(let i = 0; i < bits.length; i++){
            mask = (mask << 1 | Number(bits[i])) & count - 1;
            if (i >= k - 1) masks.add(mask);
        }
        return masks.size === count;
    };
export function solve(data: unknown): unknown { return implementation(data); }
