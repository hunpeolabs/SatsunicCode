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

function alternating(d) {
    const a = [
        adjacency(d.n, d.redEdges, true),
        adjacency(d.n, d.blueEdges, true)
    ], dist = Array.from({
        length: d.n
    }, ()=>[
            -1,
            -1
        ]), q = [
        [
            0,
            0
        ],
        [
            0,
            1
        ]
    ];
    dist[0] = [
        0,
        0
    ];
    for(let i = 0; i < q.length; i++){
        const [u, last] = q[i], next = 1 - last;
        for (const v of a[next][u])if (dist[v][next] === -1) {
            dist[v][next] = dist[u][last] + 1;
            q.push([
                v,
                next
            ]);
        }
    }
    return dist.map(([a, b])=>a === -1 ? b : b === -1 ? a : Math.min(a, b));
}

const implementation = alternating;
export function solve(data: unknown): unknown { return implementation(data); }
