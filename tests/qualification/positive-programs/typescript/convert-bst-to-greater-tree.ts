// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function greaterReference(t) {
    const by = byId(t), sums = new Map();
    let total = 0;
    function visit(current) {
        if (current === null) return;
        const n = by.get(current);
        visit(n.right);
        total += n.value;
        sums.set(n.id, total);
        visit(n.left);
    }
    visit(t.root);
    return [
        ...sums
    ].sort((a, b)=>a[0] - b[0]);
}

const implementation = (d)=>greaterReference(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
