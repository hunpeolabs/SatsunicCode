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

const implementation = ({ values, k })=>{
        const head = chain(values);
        if (!head) return [];
        let tail = head, length = 1;
        while(tail.next){
            tail = tail.next;
            length++;
        }
        const offset = k % length;
        if (!offset) return ids(head);
        tail.next = head;
        let before = head;
        for(let i = 1; i < length - offset; i++)before = before.next;
        const newHead = before.next;
        before.next = null;
        return ids(newHead);
    };
export function solve(data: unknown): unknown { return implementation(data); }
