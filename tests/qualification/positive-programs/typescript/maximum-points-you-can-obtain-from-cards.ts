// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function cards(a, k) {
    const width = a.length - k, total = a.reduce((s, v)=>s + v, 0);
    if (!width) return total;
    let sum = 0;
    for(let i = 0; i < width; i++)sum += a[i];
    let minimum = sum;
    for(let i = width; i < a.length; i++){
        sum += a[i] - a[i - width];
        minimum = Math.min(minimum, sum);
    }
    return total - minimum;
}

const implementation = (d)=>cards(d.cards, d.k);
export function solve(data: unknown): unknown { return implementation(data); }
