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

const implementation = ({ values, tailNext })=>{
        const nodes = nodeArray(values);
        if (nodes.length) nodes.at(-1).next = tailNext === null ? null : nodes[tailNext];
        let slow = nodes[0] ?? null, fast = slow;
        while(fast?.next){
            slow = slow.next;
            fast = fast.next.next;
            if (slow === fast) return true;
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
