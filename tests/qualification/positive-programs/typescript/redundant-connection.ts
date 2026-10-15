// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.
class Sets {
    parent;
    size;
    constructor(n){
        this.parent = Array.from({
            length: n
        }, (_, i)=>i);
        this.size = Array(n).fill(1);
    }
    find(a) {
        while(this.parent[a] !== a){
            this.parent[a] = this.parent[this.parent[a]];
            a = this.parent[a];
        }
        return a;
    }
    union(a, b) {
        let x = this.find(a), y = this.find(b);
        if (x === y) return false;
        if (this.size[x] < this.size[y]) [x, y] = [
            y,
            x
        ];
        this.parent[y] = x;
        this.size[x] = this.size[x] + this.size[y];
        return true;
    }
}

const implementation = ({ edges })=>{
        const sets = new Sets(edges.length + 1);
        for (const [a, b] of edges)if (!sets.union(a, b)) return [
            a,
            b
        ];
        throw Error("IMPOSSIBLE_NO_CYCLE");
    };
export function solve(data: unknown): unknown { return implementation(data); }
