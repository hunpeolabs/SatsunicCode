// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function completeness(t) {
    const by = byId(t), queue = [
        t.root
    ];
    let gap = false;
    for(let i = 0; i < queue.length; i++){
        const current = queue[i];
        if (current === null) {
            gap = true;
            continue;
        }
        if (gap) return false;
        const n = by.get(current);
        queue.push(n.left, n.right);
    }
    return true;
}

const implementation = (d)=>completeness(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
