// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.
function nodeArray(values) {
    const nodes = values.map((value, id)=>({
            id,
            value,
            next: null
        }));
    for(let i = 0; i + 1 < nodes.length; i++)nodes[i].next = nodes[i + 1];
    return nodes;
}

const chain = (values)=>nodeArray(values)[0] ?? null;

function ids(head) {
    const result = [];
    for(let current = head; current; current = current.next)result.push(current.id);
    return result;
}

function reverse(head) {
    let previous = null, current = head;
    while(current){
        const next = current.next;
        current.next = previous;
        previous = current;
        current = next;
    }
    return previous;
}

const implementation = ({ values })=>{
        const head = chain(values);
        if (!head) return [];
        let slow = head, fast = head;
        while(fast.next?.next){
            slow = slow.next;
            fast = fast.next.next;
        }
        let back = reverse(slow.next);
        slow.next = null;
        let front = head;
        while(back){
            const firstNext = front.next, backNext = back.next;
            front.next = back;
            back.next = firstNext;
            front = firstNext;
            back = backNext;
        }
        return ids(head);
    };
export function solve(data: unknown): unknown { return implementation(data); }
