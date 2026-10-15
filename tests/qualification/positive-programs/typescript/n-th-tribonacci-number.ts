// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ n })=>{
        if (!n) return "0";
        if (n < 3) return "1";
        let a = 0n, b = 1n, c = 1n;
        for(let i = 3; i <= n; i++)[a, b, c] = [
            b,
            c,
            a + b + c
        ];
        return c.toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
