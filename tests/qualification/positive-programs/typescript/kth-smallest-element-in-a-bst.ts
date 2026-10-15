// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function kthReference(t, rank) {
    const by = byId(t), stack = [];
    let current = t.root;
    while(current !== null || stack.length){
        while(current !== null){
            stack.push(current);
            current = by.get(current).left;
        }
        const n = by.get(stack.pop());
        if (--rank === 0) return n.value;
        current = n.right;
    }
    throw Error("rank");
}

const implementation = (d)=>kthReference(d.tree, d.k);
export function solve(data: unknown): unknown { return implementation(data); }
