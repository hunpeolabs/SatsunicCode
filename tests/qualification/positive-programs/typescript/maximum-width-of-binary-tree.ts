// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function width(t) {
    if (t.root === null) return "0";
    const by = byId(t);
    let level = [
        [
            t.root,
            0n
        ]
    ], best = 1n;
    while(level.length){
        const base = level[0][1], last = level.at(-1)[1], current = last - base + 1n;
        if (current > best) best = current;
        const next = [];
        for (const [currentId, pos] of level){
            const n = by.get(currentId), p = pos - base;
            if (n.left !== null) next.push([
                n.left,
                p * 2n
            ]);
            if (n.right !== null) next.push([
                n.right,
                p * 2n + 1n
            ]);
        }
        level = next;
    }
    return String(best);
}

const implementation = (d)=>width(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
