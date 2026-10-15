// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function bellman(n, edges, start, steps = n - 1) {
    let d = Array(n).fill(Infinity);
    d[start] = 0;
    for(let i = 0; i < steps; i++){
        const next = [
            ...d
        ];
        let change = false;
        for (const [u, v, w] of edges)if (d[u] + w < next[v]) {
            next[v] = d[u] + w;
            change = true;
        }
        d = next;
        if (!change) break;
    }
    return d;
}

function flights(d) {
    const best = bellman(d.n, d.flights, d.src, d.k + 1)[d.dst];
    return Number.isFinite(best) ? best : -1;
}

const implementation = flights;
export function solve(data: unknown): unknown { return implementation(data); }
