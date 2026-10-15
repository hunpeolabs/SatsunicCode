// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        let front = null, back = null, size = 0;
        const enqueue = (value)=>{
            const node = {
                value,
                next: null
            };
            if (back) back.next = node;
            else front = node;
            back = node;
            size++;
        };
        const dequeue = ()=>{
            if (!front) return null;
            const value = front.value;
            front = front.next;
            size--;
            if (!front) back = null;
            return value;
        };
        return operations.map((operation)=>{
            if (operation.op === "push") {
                const earlier = size;
                enqueue(operation.value);
                for(let i = 0; i < earlier; i++)enqueue(dequeue());
                return null;
            }
            if (operation.op === "pop") return dequeue();
            if (operation.op === "top") return front?.value ?? null;
            return size === 0;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
