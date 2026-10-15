// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ heights: a })=>{
        let i = 0, j = a.length - 1, best = 0;
        while(i < j){
            best = Math.max(best, (j - i) * Math.min(a[i], a[j]));
            if (a[i] <= a[j]) i++;
            else j--;
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
