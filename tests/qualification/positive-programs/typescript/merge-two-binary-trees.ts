// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const empty = ()=>({
        root: null,
        nodes: []
    });

const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function merge(a, b) {
    if (a.root === null && b.root === null) return empty();
    const am = mapTree(a), bm = mapTree(b), queue = [
        [
            a.root,
            b.root
        ]
    ], nodes = [];
    for(let at = 0; at < queue.length; at++){
        const [x, y] = queue[at], an = x === null ? undefined : am.get(x), bn = y === null ? undefined : bm.get(y);
        const n = {
            id: at,
            value: (an?.value ?? 0) + (bn?.value ?? 0),
            left: null,
            right: null
        };
        for (const side of [
            "left",
            "right"
        ]){
            const childA = an?.[side] ?? null, childB = bn?.[side] ?? null;
            if (childA !== null || childB !== null) {
                n[side] = queue.length;
                queue.push([
                    childA,
                    childB
                ]);
            }
        }
        nodes.push(n);
    }
    return {
        root: 0,
        nodes
    };
}

const implementation = ({ a, b })=>merge(a, b);
export function solve(data: unknown): unknown { return implementation(data); }
