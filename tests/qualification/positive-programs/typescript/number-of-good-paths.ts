// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
class Union {
    parent;
    size;
    constructor(n){
        this.parent = Array.from({
            length: n
        }, (_, i)=>i);
        this.size = Array(n).fill(1);
    }
    find(x) {
        while(this.parent[x] !== x){
            this.parent[x] = this.parent[this.parent[x]];
            x = this.parent[x];
        }
        return x;
    }
    join(a, b) {
        let x = this.find(a), y = this.find(b);
        if (x === y) return false;
        if (this.size[x] < this.size[y]) [x, y] = [
            y,
            x
        ];
        this.parent[y] = x;
        this.size[x] += this.size[y];
        return true;
    }
}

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

function goodPaths(d) {
    const a = adjacency(d.values.length, d.edges), u = new Union(d.values.length), groups = new Map();
    d.values.forEach((v, i)=>{
        if (!groups.has(v)) groups.set(v, []);
        groups.get(v).push(i);
    });
    let count = d.values.length;
    for (const v of [
        ...groups.keys()
    ].sort((a, b)=>a - b)){
        for (const i of groups.get(v))for (const j of a[i])if (d.values[j] <= v) u.join(i, j);
        const counts = new Map();
        for (const i of groups.get(v)){
            const root = u.find(i);
            counts.set(root, (counts.get(root) ?? 0) + 1);
        }
        for (const c of counts.values())count += c * (c - 1) / 2;
    }
    return count;
}

const implementation = goodPaths;
export function solve(data: unknown): unknown { return implementation(data); }
