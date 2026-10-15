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

const implementation = ({ a, b })=>{
        let left = chain(a), right = chain(b), carry = 0;
        const dummy = {
            id: -1,
            value: 0,
            next: null
        };
        let tail = dummy, id = 0;
        while(left || right || carry){
            const sum = (left?.value ?? 0) + (right?.value ?? 0) + carry;
            tail.next = {
                id: id++,
                value: sum % 10,
                next: null
            };
            tail = tail.next;
            carry = Math.floor(sum / 10);
            left = left?.next ?? null;
            right = right?.next ?? null;
        }
        return vals(dummy.next);
    };
export function solve(data: unknown): unknown { return implementation(data); }
