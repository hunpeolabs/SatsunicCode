// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
function bstForestReference(n) {
    const memo = new Map();
    function all(lo, hi) {
        if (lo > hi) return [
            "#"
        ];
        const key = `${lo}:${hi}`;
        if (memo.has(key)) return memo.get(key);
        const out = [];
        for(let root = lo; root <= hi; root++)for (const left of all(lo, root - 1))for (const right of all(root + 1, hi))out.push(`${root},${left},${right}`);
        memo.set(key, out);
        return out;
    }
    return all(1, n);
}

const implementation = (d)=>bstForestReference(d.n);
export function solve(data: unknown): unknown { return implementation(data); }
