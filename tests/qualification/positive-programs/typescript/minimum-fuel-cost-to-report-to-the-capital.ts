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

function fuel(d) {
    const a = adjacency(d.n, d.roads), parent = Array(d.n).fill(-1), order = [
        0
    ], size = Array(d.n).fill(1);
    for(let i = 0; i < order.length; i++)for (const v of a[order[i]])if (v !== parent[order[i]]) {
        parent[v] = order[i];
        order.push(v);
    }
    let total = 0;
    for(let i = order.length - 1; i > 0; i--){
        const v = order[i];
        total += Math.ceil(size[v] / d.seats);
        size[parent[v]] += size[v];
    }
    return total;
}

const implementation = fuel;
export function solve(data: unknown): unknown { return implementation(data); }
