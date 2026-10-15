// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function reachable(a, start) {
    const seen = new Set([
        start
    ]), q = [
        start
    ];
    for(let i = 0; i < q.length; i++)for (const v of a[q[i]])if (!seen.has(v)) {
        seen.add(v);
        q.push(v);
    }
    return seen;
}

function bombEdges(bombs) {
    return bombs.map(([x, y, r])=>bombs.map(([a, b])=>(x - a) ** 2 + (y - b) ** 2 <= r * r));
}

function detonate(bombs) {
    const a = bombEdges(bombs).map((row)=>row.flatMap((v, i)=>v ? [
                i
            ] : []));
    return a.length ? Math.max(...a.map((_, i)=>reachable(a, i).size)) : 0;
}

const implementation = (d)=>detonate(d.bombs);
export function solve(data: unknown): unknown { return implementation(data); }
