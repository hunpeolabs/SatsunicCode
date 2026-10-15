// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function kadane(a) {
    let end = a[0], best = end;
    for(let i = 1; i < a.length; i++){
        const v = a[i];
        end = Math.max(v, end + v);
        best = Math.max(best, end);
    }
    return best;
}

const implementation = (d)=>kadane(d.values);
export function solve(data: unknown): unknown { return implementation(data); }
