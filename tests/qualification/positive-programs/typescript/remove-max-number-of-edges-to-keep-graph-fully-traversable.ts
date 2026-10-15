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

function removable(d) {
    const alice = new Union(d.n), bob = new Union(d.n);
    let used = 0;
    for (const [type, a, b] of d.edges)if (type === 3) {
        const x = alice.join(a - 1, b - 1), y = bob.join(a - 1, b - 1);
        if (x || y) used++;
    }
    for (const [type, a, b] of d.edges)if (type === 1 ? alice.join(a - 1, b - 1) : type === 2 ? bob.join(a - 1, b - 1) : false) used++;
    if (Array.from({
        length: d.n
    }, (_, i)=>i).some((i)=>alice.find(i) !== alice.find(0) || bob.find(i) !== bob.find(0))) return -1;
    return d.edges.length - used;
}

const implementation = removable;
export function solve(data: unknown): unknown { return implementation(data); }
