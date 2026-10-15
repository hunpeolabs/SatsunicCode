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

function vals(head) {
    const result = [];
    for(let current = head; current; current = current.next)result.push(current.value);
    return result;
}

const implementation = ({ values })=>{
        const dummy = {
            id: -1,
            value: 0,
            next: null
        };
        let current = chain(values);
        while(current){
            const next = current.next;
            let before = dummy;
            while(before.next && before.next.value <= current.value)before = before.next;
            current.next = before.next;
            before.next = current;
            current = next;
        }
        return vals(dummy.next);
    };
export function solve(data: unknown): unknown { return implementation(data); }
