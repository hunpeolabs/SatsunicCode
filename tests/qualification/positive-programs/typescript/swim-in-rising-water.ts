// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
const dirs = [
    [
        1,
        0
    ],
    [
        -1,
        0
    ],
    [
        0,
        1
    ],
    [
        0,
        -1
    ]
];

function neighbors(g, r, c) {
    return dirs.map(([dr, dc])=>[
            r + dr,
            c + dc
        ]).filter(([x, y])=>x >= 0 && x < g.length && y >= 0 && y < g[0].length);
}

class Heap {
    a = [];
    push(x) {
        let i = this.a.length;
        this.a.push(x);
        while(i > 0){
            const p = i - 1 >> 1;
            if (this.a[p][0] <= x[0]) break;
            this.a[i] = this.a[p];
            i = p;
        }
        this.a[i] = x;
    }
    pop() {
        if (!this.a.length) return;
        const out = this.a[0], last = this.a.pop();
        if (this.a.length) {
            let i = 0;
            while(2 * i + 1 < this.a.length){
                let c = 2 * i + 1;
                if (c + 1 < this.a.length && this.a[c + 1][0] < this.a[c][0]) c++;
                if (this.a[c][0] >= last[0]) break;
                this.a[i] = this.a[c];
                i = c;
            }
            this.a[i] = last;
        }
        return out;
    }
}

function swim(g) {
    const n = g.length, d = Array(n * n).fill(Infinity), heap = new Heap();
    d[0] = g[0][0];
    heap.push([
        d[0],
        0
    ]);
    while(heap.a.length){
        const [cost, u] = heap.pop();
        if (cost !== d[u]) continue;
        if (u === n * n - 1) return cost;
        for (const [r, c] of neighbors(g, Math.floor(u / n), u % n)){
            const v = r * n + c, x = Math.max(cost, g[r][c]);
            if (x < d[v]) {
                d[v] = x;
                heap.push([
                    x,
                    v
                ]);
            }
        }
    }
    throw Error("grid");
}

const implementation = (d)=>swim(d.grid);
export function solve(data: unknown): unknown { return implementation(data); }
