// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function maxPathReference(t) {
    const by = byId(t);
    let best = -Infinity;
    function gain(current) {
        if (current === null) return 0;
        const n = by.get(current), left = Math.max(0, gain(n.left)), right = Math.max(0, gain(n.right));
        best = Math.max(best, n.value + left + right);
        return n.value + Math.max(left, right);
    }
    gain(t.root);
    return best;
}

const implementation = (d)=>maxPathReference(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
