// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
const gcd = (a, b)=>{
    while(b)[a, b] = [
        b,
        a % b
    ];
    return a;
};

const implementation = ({ a, b })=>a + b === b + a ? a.slice(0, gcd(a.length, b.length)) : "";
export function solve(data: unknown): unknown { return implementation(data); }
