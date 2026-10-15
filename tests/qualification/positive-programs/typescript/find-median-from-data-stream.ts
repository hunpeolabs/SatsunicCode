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

const implementation = ({ operations })=>{
        const lower = new Heap((a, b)=>b - a), upper = new Heap((a, b)=>a - b);
        return operations.map((op)=>{
            if (op.op === "add") {
                if (!lower.size || op.value <= lower.peek()) lower.push(op.value);
                else upper.push(op.value);
                if (lower.size > upper.size + 1) upper.push(lower.pop());
                if (upper.size > lower.size) lower.push(upper.pop());
                return null;
            }
            if (!lower.size) return null;
            if (lower.size > upper.size) return {
                numerator: lower.peek(),
                denominator: 1
            };
            const sum = lower.peek() + upper.peek();
            return sum % 2 ? {
                numerator: sum,
                denominator: 2
            } : {
                numerator: sum / 2,
                denominator: 1
            };
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
