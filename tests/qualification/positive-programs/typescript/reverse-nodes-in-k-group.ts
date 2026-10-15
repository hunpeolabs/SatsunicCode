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
        const dummy = {
            id: -1,
            value: 0,
            next: chain(values)
        };
        let before = dummy;
        for(;;){
            let last = before;
            for(let i = 0; i < k && last; i++)last = last.next;
            if (!last) break;
            const after = last.next, first = before.next;
            let previous = after, current = first;
            while(current !== after){
                const next = current.next;
                current.next = previous;
                previous = current;
                current = next;
            }
            before.next = last;
            before = first;
        }
        return ids(dummy.next);
    };
export function solve(data: unknown): unknown { return implementation(data); }
