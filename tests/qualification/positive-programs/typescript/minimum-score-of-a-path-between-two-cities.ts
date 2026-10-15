// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function adjacency(n, edges, directed = false) {
    const a = Array.from({
        length: n
    }, ()=>[]);
    for (const e of edges){
        a[e[0]].push(e[1]);
        if (!directed) a[e[1]].push(e[0]);
    }
    return a;
}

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

function score(d) {
    const seen = reachable(adjacency(d.n, d.roads.map(([u, v])=>[
            u - 1,
            v - 1
        ])), 0);
    return Math.min(...d.roads.filter(([u])=>seen.has(u - 1)).map(([, , w])=>w));
}

const implementation = score;
export function solve(data: unknown): unknown { return implementation(data); }
