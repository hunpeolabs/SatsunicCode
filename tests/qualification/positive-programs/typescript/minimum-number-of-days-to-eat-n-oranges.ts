// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function oranges(n) {
    const memo = new Map([
        [
            0,
            0
        ],
        [
            1,
            1
        ]
    ]);
    function f(x) {
        if (memo.has(x)) return memo.get(x);
        const v = 1 + Math.min(x % 2 + f(Math.floor(x / 2)), x % 3 + f(Math.floor(x / 3)));
        memo.set(x, v);
        return v;
    }
    return f(n);
}

const implementation = (d)=>oranges(d.n);
export function solve(data: unknown): unknown { return implementation(data); }
