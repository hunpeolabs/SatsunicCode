// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
function counts(s) {
    const out = Array(26).fill(0);
    for (const c of s)out[c.charCodeAt(0) - 97] = out[c.charCodeAt(0) - 97] + 1;
    return out;
}

const implementation = ({ stickers, target })=>{
        const supplies = stickers.map(counts), memo = new Map([
            [
                "",
                0
            ]
        ]);
        const solve = (remaining)=>{
            const known = memo.get(remaining);
            if (known !== undefined) return known;
            const needed = counts(remaining), first = remaining.charCodeAt(0) - 97;
            let best = Infinity;
            for (const supply of supplies)if (supply[first]) {
                const next = needed.map((count, i)=>String.fromCharCode(97 + i).repeat(Math.max(0, count - supply[i]))).join("");
                if (next !== remaining) best = Math.min(best, 1 + solve(next));
            }
            memo.set(remaining, best);
            return best;
        };
        const result = solve([
            ...target
        ].sort().join(""));
        return Number.isFinite(result) ? result : -1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
