// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
function lcs(a, b) {
    let row = Array(b.length + 1).fill(0);
    for (const c of a){
        const next = Array(b.length + 1).fill(0);
        for(let j = 1; j <= b.length; j++)next[j] = c === b[j - 1] ? row[j - 1] + 1 : Math.max(row[j], next[j - 1]);
        row = next;
    }
    return row[b.length];
}

const implementation = ({ a, b })=>lcs(a, b);
export function solve(data: unknown): unknown { return implementation(data); }
