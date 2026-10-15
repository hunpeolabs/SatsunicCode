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

const implementation = ({ values, next, headA, headB })=>{
        const nodes = nodeArray(values);
        for(let i = 0; i < nodes.length; i++)nodes[i].next = next[i] === null ? null : nodes[next[i]];
        const a = headA === null ? null : nodes[headA], b = headB === null ? null : nodes[headB];
        let left = a, right = b;
        while(left !== right){
            left = left ? left.next : b;
            right = right ? right.next : a;
        }
        return left?.id ?? null;
    };
export function solve(data: unknown): unknown { return implementation(data); }
