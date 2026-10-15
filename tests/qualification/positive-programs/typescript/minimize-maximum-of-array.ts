// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function minimumMaximum(a) {
    let sum = 0, best = 0;
    for(let i = 0; i < a.length; i++){
        sum += a[i];
        best = Math.max(best, Math.floor((sum + i) / (i + 1)));
    }
    return best;
}

const implementation = (d)=>minimumMaximum(d.values);
export function solve(data: unknown): unknown { return implementation(data); }
