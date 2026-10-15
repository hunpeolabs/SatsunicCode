// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const out = values.map(String).sort((a, b)=>a + b > b + a ? -1 : a + b < b + a ? 1 : 0).join("");
        return out[0] === "0" ? "0" : out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
