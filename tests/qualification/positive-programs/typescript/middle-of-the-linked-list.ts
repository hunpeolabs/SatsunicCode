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

const implementation = ({ values })=>{
        let slow = chain(values), fast = slow;
        while(fast?.next){
            slow = slow.next;
            fast = fast.next.next;
        }
        return slow?.id ?? null;
    };
export function solve(data: unknown): unknown { return implementation(data); }
