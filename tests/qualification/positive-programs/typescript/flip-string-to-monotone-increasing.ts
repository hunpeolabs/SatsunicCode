// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ bits })=>{
        let ones = 0, flips = 0;
        for (const bit of bits)if (bit === "1") ones++;
        else flips = Math.min(flips + 1, ones);
        return flips;
    };
export function solve(data: unknown): unknown { return implementation(data); }
