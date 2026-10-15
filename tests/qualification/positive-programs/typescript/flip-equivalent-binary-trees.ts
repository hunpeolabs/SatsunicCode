// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function flipReference(a, b) {
    const intern = new Map();
    function code(t) {
        const by = byId(t);
        function visit(current) {
            if (current === null) return 0;
            const n = by.get(current), x = visit(n.left), y = visit(n.right), key = `${n.value}|${Math.min(x, y)}|${Math.max(x, y)}`;
            if (!intern.has(key)) intern.set(key, intern.size + 1);
            return intern.get(key);
        }
        return visit(t.root);
    }
    return code(a) === code(b);
}

const implementation = (d)=>flipReference(d.a, d.b);
export function solve(data: unknown): unknown { return implementation(data); }
