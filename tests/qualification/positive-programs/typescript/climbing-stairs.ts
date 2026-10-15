// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ steps })=>{
        let a = 1n, b = 1n;
        for(let i = 0; i < steps; i++)[a, b] = [
            b,
            a + b
        ];
        return a.toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
