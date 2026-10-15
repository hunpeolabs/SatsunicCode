// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function goodReference(t) {
    const by = byId(t), stack = [
        [
            t.root,
            -Infinity
        ]
    ];
    let total = 0;
    while(stack.length){
        const [current, max] = stack.pop();
        if (current === null) continue;
        const n = by.get(current);
        if (n.value >= max) total++;
        const next = Math.max(max, n.value);
        stack.push([
            n.left,
            next
        ], [
            n.right,
            next
        ]);
    }
    return total;
}

const implementation = (d)=>goodReference(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
