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

function largestColor(d) {
    const n = d.colors.length, a = adjacency(n, d.edges, true), degree = Array(n).fill(0), dp = Array.from({
        length: n
    }, ()=>Array(26).fill(0));
    for (const [, v] of d.edges)degree[v]++;
    const q = degree.flatMap((v, i)=>v === 0 ? [
            i
        ] : []);
    let best = 0;
    for(let i = 0; i < q.length; i++){
        const u = q[i], c = d.colors.charCodeAt(u) - 97;
        dp[u][c]++;
        best = Math.max(best, ...dp[u]);
        for (const v of a[u]){
            for(let k = 0; k < 26; k++)dp[v][k] = Math.max(dp[v][k], dp[u][k]);
            if ((degree[v] = degree[v] - 1) === 0) q.push(v);
        }
    }
    return q.length === n ? best : -1;
}

const implementation = largestColor;
export function solve(data: unknown): unknown { return implementation(data); }
