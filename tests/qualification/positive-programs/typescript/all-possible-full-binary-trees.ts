// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
function fullReference(n) {
    const memo = new Map();
    function all(count) {
        if (count === 1) return [
            "0,#,#"
        ];
        if (count % 2 === 0) return [];
        if (memo.has(count)) return memo.get(count);
        const out = [];
        for(let left = 1; left < count; left += 2)for (const a of all(left))for (const b of all(count - left - 1))out.push(`0,${a},${b}`);
        memo.set(count, out);
        return out;
    }
    return all(n);
}

const implementation = (d)=>fullReference(d.n);
export function solve(data: unknown): unknown { return implementation(data); }
