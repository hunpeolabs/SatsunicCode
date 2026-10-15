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

const implementation = ({ values, pivot })=>{
        const low = {
            id: -1,
            value: 0,
            next: null
        }, high = {
            id: -1,
            value: 0,
            next: null
        };
        let lowTail = low, highTail = high, current = chain(values);
        while(current){
            const next = current.next;
            current.next = null;
            if (current.value < pivot) {
                lowTail.next = current;
                lowTail = current;
            } else {
                highTail.next = current;
                highTail = current;
            }
            current = next;
        }
        lowTail.next = high.next;
        return ids(low.next);
    };
export function solve(data: unknown): unknown { return implementation(data); }
