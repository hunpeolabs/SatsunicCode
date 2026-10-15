// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, k })=>{
        if (k > a.length) return [];
        const queue = new Int32Array(k), out = [];
        let head = 0, count = 0;
        for(let i = 0; i < a.length; i++){
            while(count && queue[head] <= i - k){
                head = (head + 1) % k;
                count--;
            }
            while(count && a[queue[(head + count - 1) % k]] <= a[i])count--;
            queue[(head + count) % k] = i;
            count++;
            if (i >= k - 1) out.push(a[queue[head]]);
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
