// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        let end = text.length - 1;
        while(end >= 0 && text[end] === " ")end--;
        let start = end;
        while(start >= 0 && text[start] !== " ")start--;
        return end - start;
    };
export function solve(data: unknown): unknown { return implementation(data); }
