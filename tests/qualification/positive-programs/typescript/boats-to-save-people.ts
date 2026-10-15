// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ weights, limit })=>{
        const a = weights.slice().sort((a, b)=>a - b);
        let i = 0, j = a.length - 1, boats = 0;
        while(i <= j){
            if (i < j && a[i] + a[j] <= limit) i++;
            j--;
            boats++;
        }
        return boats;
    };
export function solve(data: unknown): unknown { return implementation(data); }
