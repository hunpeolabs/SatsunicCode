// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function robberReference(t) {
    const by = byId(t);
    function visit(current) {
        if (current === null) return [
            0,
            0
        ];
        const n = by.get(current), left = visit(n.left), right = visit(n.right);
        return [
            Math.max(...left) + Math.max(...right),
            n.value + left[0] + right[0]
        ];
    }
    return Math.max(...visit(t.root));
}

const implementation = (d)=>robberReference(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
