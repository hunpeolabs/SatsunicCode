// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b })=>{
        const x = new Set(a), y = new Set(b);
        return [
            [
                ...x
            ].filter((v)=>!y.has(v)).sort((a, b)=>a - b),
            [
                ...y
            ].filter((v)=>!x.has(v)).sort((a, b)=>a - b)
        ];
    };
export function solve(data: unknown): unknown { return implementation(data); }
