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
        const head = chain(values);
        for(let node = head; node; node = node.next)while(node.next?.value === node.value)node.next = node.next.next;
        return vals(head);
    };
export function solve(data: unknown): unknown { return implementation(data); }
