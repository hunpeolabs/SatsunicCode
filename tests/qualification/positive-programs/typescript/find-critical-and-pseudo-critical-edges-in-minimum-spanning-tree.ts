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

function mstClasses(d) {
    const ordered = d.edges.map(([a, b, w], i)=>({
            a,
            b,
            w,
            i
        })).sort((a, b)=>a.w - b.w || a.i - b.i);
    function cost(skip = -1, force = -1) {
        const u = new Union(d.n);
        let sum = 0, count = 0;
        if (force !== -1) {
            const [a, b, w] = d.edges[force];
            u.join(a, b);
            sum = w;
            count++;
        }
        for (const e of ordered)if (e.i !== skip && e.i !== force && u.join(e.a, e.b)) {
            sum += e.w;
            count++;
        }
        return count === d.n - 1 ? sum : Infinity;
    }
    const baseline = cost(), critical = [], pseudoCritical = [];
    for(let i = 0; i < d.edges.length; i++)if (cost(i) > baseline) critical.push(i);
    else if (cost(-1, i) === baseline) pseudoCritical.push(i);
    return {
        critical,
        pseudoCritical
    };
}

const implementation = mstClasses;
export function solve(data: unknown): unknown { return implementation(data); }
