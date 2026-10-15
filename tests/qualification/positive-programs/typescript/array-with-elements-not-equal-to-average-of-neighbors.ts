// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const a = values.slice().sort((a, b)=>a - b);
        for(let i = 1; i + 1 < a.length; i += 2)[a[i], a[i + 1]] = [
            a[i + 1],
            a[i]
        ];
        return a;
    };
export function solve(data: unknown): unknown { return implementation(data); }
