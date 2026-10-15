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

const implementation = ({ values })=>ids(reverse(chain(values)));
export function solve(data: unknown): unknown { return implementation(data); }
