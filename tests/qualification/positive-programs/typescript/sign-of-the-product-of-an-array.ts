// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        let sign = 1;
        for (const v of values){
            if (v === 0) return 0;
            if (v < 0) sign = -sign;
        }
        return sign;
    };
export function solve(data: unknown): unknown { return implementation(data); }
