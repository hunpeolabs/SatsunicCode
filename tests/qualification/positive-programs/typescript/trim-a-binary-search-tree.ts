// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function trimReference(t, low, high) {
    const by = byId(t), nodes = [];
    function trim(current) {
        if (current === null) return null;
        const n = by.get(current);
        if (n.value < low) return trim(n.right);
        if (n.value > high) return trim(n.left);
        const left = trim(n.left), right = trim(n.right);
        nodes.push({
            ...n,
            left,
            right
        });
        return n.id;
    }
    const root = trim(t.root);
    return {
        root,
        nodes
    };
}

const implementation = (d)=>trimReference(d.tree, d.low, d.high);
export function solve(data: unknown): unknown { return implementation(data); }
