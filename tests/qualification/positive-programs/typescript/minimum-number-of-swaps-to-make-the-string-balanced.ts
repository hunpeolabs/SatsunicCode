// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ brackets })=>{
        let balance = 0, min = 0;
        for (const c of brackets){
            balance += c === "[" ? 1 : -1;
            min = Math.min(min, balance);
        }
        return Math.max(0, Math.ceil(-min / 2));
    };
export function solve(data: unknown): unknown { return implementation(data); }
