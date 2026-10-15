// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ words: a })=>{
        if (!a.length) return "";
        let i = 0;
        while(i < a[0].length && a.every((s)=>s[i] === a[0][i]))i++;
        return a[0].slice(0, i);
    };
export function solve(data: unknown): unknown { return implementation(data); }
