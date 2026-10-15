// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function closest(d) {
    const distance = (s)=>{
        const a = Array(d.edges.length).fill(-1);
        let v = s, step = 0;
        while(v !== -1 && a[v] === -1){
            a[v] = step++;
            v = d.edges[v];
        }
        return a;
    }, a = distance(d.node1), b = distance(d.node2);
    let answer = -1, best = Infinity;
    for(let i = 0; i < a.length; i++)if (a[i] !== -1 && b[i] !== -1 && Math.max(a[i], b[i]) < best) {
        best = Math.max(a[i], b[i]);
        answer = i;
    }
    return answer;
}

const implementation = closest;
export function solve(data: unknown): unknown { return implementation(data); }
