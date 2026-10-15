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

const implementation = ({ values, left, right })=>{
        const dummy = {
            id: -1,
            value: 0,
            next: chain(values)
        };
        let before = dummy;
        for(let i = 1; i < left; i++)before = before.next;
        const first = before.next;
        for(let i = 0; i < right - left; i++){
            const moved = first.next;
            first.next = moved.next;
            moved.next = before.next;
            before.next = moved;
        }
        return ids(dummy.next);
    };
export function solve(data: unknown): unknown { return implementation(data); }
