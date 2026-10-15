// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function iteratorReference(t, operations) {
    const by = byId(t), stack = [];
    function pushLeft(current) {
        while(current !== null){
            stack.push(current);
            current = by.get(current).left;
        }
    }
    pushLeft(t.root);
    return operations.map((op)=>{
        if (op === "hasNext") return stack.length > 0;
        if (!stack.length) return null;
        const n = by.get(stack.pop());
        pushLeft(n.right);
        return n.value;
    });
}

const implementation = (d)=>iteratorReference(d.tree, d.operations);
export function solve(data: unknown): unknown { return implementation(data); }
