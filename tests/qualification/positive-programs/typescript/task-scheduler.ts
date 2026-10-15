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

const implementation = ({ tasks, cooldown })=>{
        const counts = new Map();
        for (const label of tasks)counts.set(label, (counts.get(label) ?? 0) + 1);
        const heap = new Heap((a, b)=>b.count - a.count || a.label.localeCompare(b.label), [
            ...counts
        ].map(([label, count])=>({
                label,
                count
            })));
        const waiting = [];
        let time = 0;
        while(heap.size || waiting.length){
            if (!heap.size && waiting[0].ready > time) time = waiting[0].ready;
            while(waiting.length && waiting[0].ready <= time)heap.push(waiting.shift().entry);
            const entry = heap.pop();
            entry.count--;
            if (entry.count) waiting.push({
                ready: time + cooldown + 1,
                entry
            });
            time++;
        }
        return time;
    };
export function solve(data: unknown): unknown { return implementation(data); }
