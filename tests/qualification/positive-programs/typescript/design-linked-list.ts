// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.
function vals(head) {
    const result = [];
    for(let current = head; current; current = current.next)result.push(current.value);
    return result;
}

const implementation = ({ operations })=>{
        const dummy = {
            id: -1,
            value: 0,
            next: null
        };
        let tail = dummy, size = 0, identity = 0;
        const results = operations.map((operation)=>{
            if (operation.op === "get") {
                if (operation.index < 0 || operation.index >= size) return -1;
                let node = dummy.next;
                for(let i = 0; i < operation.index; i++)node = node.next;
                return node.value;
            }
            if (operation.op === "deleteIndex") {
                if (operation.index >= 0 && operation.index < size) {
                    let before = dummy;
                    for(let i = 0; i < operation.index; i++)before = before.next;
                    if (before.next === tail) tail = before;
                    before.next = before.next.next;
                    size--;
                }
                return null;
            }
            const at = operation.op === "addHead" ? 0 : operation.op === "addTail" ? size : Math.max(0, operation.index);
            if (at > size) return null;
            let before = at === size ? tail : dummy;
            if (at !== size) for(let i = 0; i < at; i++)before = before.next;
            const node = {
                id: identity++,
                value: operation.value,
                next: before.next
            };
            before.next = node;
            if (at === size) tail = node;
            size++;
            return null;
        });
        return {
            results,
            values: vals(dummy.next)
        };
    };
export function solve(data: unknown): unknown { return implementation(data); }
