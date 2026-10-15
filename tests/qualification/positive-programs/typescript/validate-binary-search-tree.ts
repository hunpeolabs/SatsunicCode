// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function validateBounds(t) {
    const by = byId(t), stack = [
        [
            t.root,
            -Infinity,
            Infinity
        ]
    ];
    while(stack.length){
        const [current, lo, hi] = stack.pop();
        if (current === null) continue;
        const n = by.get(current);
        if (n.value <= lo || n.value >= hi) return false;
        stack.push([
            n.left,
            lo,
            n.value
        ], [
            n.right,
            n.value,
            hi
        ]);
    }
    return true;
}

const implementation = (d)=>validateBounds(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
