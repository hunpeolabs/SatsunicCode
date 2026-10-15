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

function merge(a, b) {
    const dummy = {
        id: -1,
        value: 0,
        next: null
    };
    let tail = dummy;
    while(a && b){
        if (a.value <= b.value) {
            tail.next = a;
            a = a.next;
        } else {
            tail.next = b;
            b = b.next;
        }
        tail = tail.next;
    }
    tail.next = a ?? b;
    return dummy.next;
}

const implementation = ({ lists })=>{
        let heads = lists.map((list)=>chain(list));
        while(heads.length > 1){
            const next = [];
            for(let i = 0; i < heads.length; i += 2)next.push(merge(heads[i], heads[i + 1] ?? null));
            heads = next;
        }
        return vals(heads[0] ?? null);
    };
export function solve(data: unknown): unknown { return implementation(data); }
