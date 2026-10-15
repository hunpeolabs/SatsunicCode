// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
function appleParents(n, edges) {
    const graph = Array.from({
        length: n
    }, ()=>[]);
    for (const [a, b] of edges){
        graph[a].push(b);
        graph[b].push(a);
    }
    const parent = Array(n).fill(-1), order = [
        0
    ];
    parent[0] = 0;
    for(let at = 0; at < order.length; at++)for (const next of graph[order[at]])if (parent[next] === -1) {
        parent[next] = order[at];
        order.push(next);
    }
    return {
        parent,
        order
    };
}

const implementation = ({ n, edges, hasApple })=>{
        const { parent, order } = appleParents(n, edges), needed = hasApple.slice();
        let total = 0;
        for(let i = order.length - 1; i > 0; i--){
            const at = order[i];
            if (needed[at]) {
                total += 2;
                needed[parent[at]] = true;
            }
        }
        return total;
    };
export function solve(data: unknown): unknown { return implementation(data); }
