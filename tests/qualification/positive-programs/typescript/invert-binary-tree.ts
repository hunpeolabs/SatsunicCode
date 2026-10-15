// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.


const implementation = (t)=>({
            root: t.root,
            nodes: t.nodes.map((n)=>({
                    ...n,
                    left: n.right,
                    right: n.left
                })).sort((a, b)=>a.id - b.id)
        });
export function solve(data: unknown): unknown { return implementation(data); }
