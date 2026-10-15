// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
class Heap {
    data = [];
    constructor(privateCompare){
        this.compare = privateCompare;
    }
    compare;
    get size() {
        return this.data.length;
    }
    peek() {
        return this.data[0];
    }
    push(value) {
        this.data.push(value);
        let i = this.data.length - 1;
        while(i){
            const parent = Math.floor((i - 1) / 2);
            if (this.compare(this.data[parent], this.data[i]) <= 0) break;
            [this.data[parent], this.data[i]] = [
                this.data[i],
                this.data[parent]
            ];
            i = parent;
        }
    }
    pop() {
        if (!this.data.length) return undefined;
        const first = this.data[0], last = this.data.pop();
        if (this.data.length) {
            this.data[0] = last;
            let i = 0;
            for(;;){
                const left = 2 * i + 1, right = left + 1;
                let best = i;
                if (left < this.data.length && this.compare(this.data[left], this.data[best]) < 0) best = left;
                if (right < this.data.length && this.compare(this.data[right], this.data[best]) < 0) best = right;
                if (best === i) break;
                [this.data[best], this.data[i]] = [
                    this.data[i],
                    this.data[best]
                ];
                i = best;
            }
        }
        return first;
    }
}

const implementation = ({ intervals, queries })=>{
        const ordered = [
            ...intervals
        ].sort((a, b)=>a[0] - b[0]), points = queries.map((value, index)=>({
                value,
                index
            })).sort((a, b)=>a.value - b.value), heap = new Heap((a, b)=>a.length - b.length || a.end - b.end), answer = Array(queries.length).fill(-1);
        let next = 0;
        for (const point of points){
            while(next < ordered.length && ordered[next][0] <= point.value){
                const [start, end] = ordered[next++];
                heap.push({
                    length: end - start + 1,
                    end
                });
            }
            while(heap.size && heap.peek().end < point.value)heap.pop();
            answer[point.index] = heap.peek()?.length ?? -1;
        }
        return answer;
    };
export function solve(data: unknown): unknown { return implementation(data); }
