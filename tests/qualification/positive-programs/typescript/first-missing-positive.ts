// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const a = values.slice();
        for(let i = 0; i < a.length; i++)while(a[i] >= 1 && a[i] <= a.length && a[a[i] - 1] !== a[i]){
            const j = a[i] - 1;
            [a[i], a[j]] = [
                a[j],
                a[i]
            ];
        }
        for(let i = 0; i < a.length; i++)if (a[i] !== i + 1) return i + 1;
        return a.length + 1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
