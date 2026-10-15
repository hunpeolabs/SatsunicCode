// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>{
        const seen = new Uint8Array(a.length + 1);
        for (const v of a)seen[v] = 1;
        return Array.from({
            length: a.length
        }, (_, i)=>i + 1).filter((v)=>!seen[v]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
