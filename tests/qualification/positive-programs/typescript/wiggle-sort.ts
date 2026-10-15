// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const a = values.slice();
        for(let i = 1; i < a.length; i++)if (i % 2 ? a[i - 1] > a[i] : a[i - 1] < a[i]) [a[i - 1], a[i]] = [
            a[i],
            a[i - 1]
        ];
        return a;
    };
export function solve(data: unknown): unknown { return implementation(data); }
