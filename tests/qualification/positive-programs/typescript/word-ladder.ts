// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function ladder(d) {
    if (d.begin === d.end) return 1;
    const remaining = new Set(d.words);
    if (!remaining.has(d.end)) return 0;
    remaining.delete(d.begin);
    const q = [
        [
            d.begin,
            1
        ]
    ];
    for(let i = 0; i < q.length; i++){
        const [w, len] = q[i];
        for(let pos = 0; pos < w.length; pos++)for(let c = 97; c <= 122; c++){
            const next = w.slice(0, pos) + String.fromCharCode(c) + w.slice(pos + 1);
            if (!remaining.has(next)) continue;
            if (next === d.end) return len + 1;
            remaining.delete(next);
            q.push([
                next,
                len + 1
            ]);
        }
    }
    return 0;
}

const implementation = ladder;
export function solve(data: unknown): unknown { return implementation(data); }
