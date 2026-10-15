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

const implementation = ({ values, parts })=>{
        let current = chain(values), length = 0;
        for(let node = current; node; node = node.next)length++;
        const base = Math.floor(length / parts), extra = length % parts, result = [];
        for(let i = 0; i < parts; i++){
            const size = base + (i < extra ? 1 : 0), head = current;
            if (size) {
                for(let j = 1; j < size; j++)current = current.next;
                const next = current.next;
                current.next = null;
                current = next;
                result.push(ids(head));
            } else result.push([]);
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
