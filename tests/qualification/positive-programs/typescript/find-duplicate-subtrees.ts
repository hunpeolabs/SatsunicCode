// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function duplicateReference(t) {
    const by = byId(t), intern = new Map(), groups = new Map();
    function signature(current) {
        if (current === null) return 0;
        const n = by.get(current), key = `${n.value}|${signature(n.left)}|${signature(n.right)}`;
        if (!intern.has(key)) intern.set(key, intern.size + 1);
        const code = intern.get(key);
        if (!groups.has(code)) groups.set(code, []);
        groups.get(code).push(current);
        return code;
    }
    signature(t.root);
    return [
        ...groups.values()
    ].filter((g)=>g.length > 1).map((g)=>Math.min(...g));
}

const implementation = (d)=>duplicateReference(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
