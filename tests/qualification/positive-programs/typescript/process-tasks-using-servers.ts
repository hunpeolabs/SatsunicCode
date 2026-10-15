// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: tries-heap; no author/oracle/bank imports at learner runtime.
class Heap {
    items;
    compare;
    constructor(compare, initial = []){
        this.compare = compare;
        this.items = [
            ...initial
        ];
        for(let i = Math.floor(this.items.length / 2) - 1; i >= 0; i--)this.sink(i);
    }
    get size() {
        return this.items.length;
    }
    peek() {
        return this.items[0];
    }
    push(value) {
        this.items.push(value);
        let i = this.items.length - 1;
        while(i > 0){
            const parent = Math.floor((i - 1) / 2);
            if (this.compare(this.items[parent], this.items[i]) <= 0) break;
            [this.items[parent], this.items[i]] = [
                this.items[i],
                this.items[parent]
            ];
            i = parent;
        }
    }
    pop() {
        if (!this.items.length) return undefined;
        const root = this.items[0], last = this.items.pop();
        if (this.items.length) {
            this.items[0] = last;
            this.sink(0);
        }
        return root;
    }
    sink(start) {
        let i = start;
        for(;;){
            let best = i;
            const left = i * 2 + 1, right = left + 1;
            if (left < this.items.length && this.compare(this.items[left], this.items[best]) < 0) best = left;
            if (right < this.items.length && this.compare(this.items[right], this.items[best]) < 0) best = right;
            if (best === i) break;
            [this.items[i], this.items[best]] = [
                this.items[best],
                this.items[i]
            ];
            i = best;
        }
    }
}

function assignServers(weights, tasks, ignoreWeights = false) {
    const idle = new Heap((a, b)=>(ignoreWeights ? 0 : weights[a] - weights[b]) + (weights[a] === weights[b] || ignoreWeights ? a - b : 0), weights.map((_, i)=>i));
    const busy = new Heap((a, b)=>a.end - b.end || a.server - b.server);
    let time = 0;
    return tasks.map((duration, i)=>{
        time = Math.max(time, i);
        const release = ()=>{
            while(busy.size && busy.peek().end <= time)idle.push(busy.pop().server);
        };
        release();
        if (!idle.size) {
            time = busy.peek().end;
            release();
        }
        const server = idle.pop();
        busy.push({
            end: time + duration,
            server
        });
        return server;
    });
}

const implementation = ({ weights, tasks })=>assignServers(weights, tasks);
export function solve(data: unknown): unknown { return implementation(data); }
