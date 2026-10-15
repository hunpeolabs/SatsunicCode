// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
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

function shortest(n, edges, start) {
    const a = Array.from({
        length: n
    }, ()=>[]);
    for (const [u, v, w] of edges)a[u].push([
        v,
        w
    ]);
    const d = Array(n).fill(Infinity), heap = new Heap();
    d[start] = 0;
    heap.push([
        0,
        start
    ]);
    while(heap.a.length){
        const [cost, u] = heap.pop();
        if (cost !== d[u]) continue;
        for (const [v, w] of a[u])if (cost + w < d[v]) {
            d[v] = cost + w;
            heap.push([
                d[v],
                v
            ]);
        }
    }
    return d;
}

function bellman(n, edges, start, steps = n - 1) {
    let d = Array(n).fill(Infinity);
    d[start] = 0;
    for(let i = 0; i < steps; i++){
        const next = [
            ...d
        ];
        let change = false;
        for (const [u, v, w] of edges)if (d[u] + w < next[v]) {
            next[v] = d[u] + w;
            change = true;
        }
        d = next;
        if (!change) break;
    }
    return d;
}

function delay(d, oracle = false) {
    const e = d.times.map(([u, v, w])=>[
            u - 1,
            v - 1,
            w
        ]), dist = oracle ? bellman(d.n, e, d.start - 1) : shortest(d.n, e, d.start - 1), max = Math.max(...dist);
    return Number.isFinite(max) ? max : -1;
}

const implementation = (d)=>delay(d);
export function solve(data: unknown): unknown { return implementation(data); }
