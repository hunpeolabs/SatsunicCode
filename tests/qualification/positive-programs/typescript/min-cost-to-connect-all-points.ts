// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
const manhattan = (a, b)=>Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

function pointCost(p) {
    if (!p.length) return 0;
    const used = Array(p.length).fill(false), distance = Array(p.length).fill(Infinity);
    distance[0] = 0;
    let total = 0;
    for(let i = 0; i < p.length; i++){
        let next = -1;
        for(let j = 0; j < p.length; j++)if (!used[j] && (next === -1 || distance[j] < distance[next])) next = j;
        total += distance[next];
        used[next] = true;
        for(let j = 0; j < p.length; j++)if (!used[j]) distance[j] = Math.min(distance[j], manhattan(p[next], p[j]));
    }
    return total;
}

const implementation = (d)=>pointCost(d.points);
export function solve(data: unknown): unknown { return implementation(data); }
