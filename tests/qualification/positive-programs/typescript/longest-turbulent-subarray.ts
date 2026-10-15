// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function turbulent(a) {
    if (!a.length) return 0;
    let up = 1, down = 1, best = 1;
    for(let i = 1; i < a.length; i++){
        if (a[i] > a[i - 1]) {
            up = down + 1;
            down = 1;
        } else if (a[i] < a[i - 1]) {
            down = up + 1;
            up = 1;
        } else up = down = 1;
        best = Math.max(best, up, down);
    }
    return best;
}

const implementation = (d)=>turbulent(d.values);
export function solve(data: unknown): unknown { return implementation(data); }
