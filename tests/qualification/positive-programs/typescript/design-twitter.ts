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
        const follows = new Map(), posts = new Map();
        let time = 0;
        return operations.map((op)=>{
            time++;
            if (op.op === "post") {
                const list = posts.get(op.user) ?? [];
                list.push({
                    tweet: op.tweet,
                    time
                });
                posts.set(op.user, list);
                return null;
            }
            if (op.op === "follow" || op.op === "unfollow") {
                if (op.follower !== op.followee) {
                    const set = follows.get(op.follower) ?? new Set();
                    if (op.op === "follow") set.add(op.followee);
                    else set.delete(op.followee);
                    follows.set(op.follower, set);
                }
                return null;
            }
            const users = new Set([
                op.user,
                ...follows.get(op.user) ?? []
            ]);
            const initial = [];
            for (const user of users){
                const list = posts.get(user);
                if (list?.length) {
                    const index = list.length - 1;
                    initial.push({
                        user,
                        index,
                        ...list[index]
                    });
                }
            }
            const heap = new Heap((a, b)=>b.time - a.time, initial), feed = [];
            while(heap.size && feed.length < 10){
                const entry = heap.pop();
                feed.push(entry.tweet);
                if (entry.index > 0) heap.push({
                    user: entry.user,
                    index: entry.index - 1,
                    ...posts.get(entry.user)[entry.index - 1]
                });
            }
            return feed;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
