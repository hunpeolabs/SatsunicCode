// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        let run = 0, total = 0;
        for (const n of values){
            run = n === 0 ? run + 1 : 0;
            total += run;
        }
        return total;
    };
export function solve(data: unknown): unknown { return implementation(data); }
