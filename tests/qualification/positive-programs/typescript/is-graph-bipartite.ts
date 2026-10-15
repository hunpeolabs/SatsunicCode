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

function bipartite(d, firstOnly = false) {
    const a = adjacency(d.n, d.edges), colors = Array(d.n).fill(-1);
    for(let start = 0; start < d.n; start++){
        if (firstOnly && start > 0) break;
        if (colors[start] !== -1) continue;
        colors[start] = 0;
        const q = [
            start
        ];
        for(let i = 0; i < q.length; i++)for (const v of a[q[i]]){
            if (colors[v] === colors[q[i]]) return false;
            if (colors[v] === -1) {
                colors[v] = 1 - colors[q[i]];
                q.push(v);
            }
        }
    }
    return true;
}

const implementation = bipartite;
export function solve(data: unknown): unknown { return implementation(data); }
