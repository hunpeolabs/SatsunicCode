// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function levels(t) {
    if (t.root === null) return [];
    const map = mapTree(t), queue = [
        t.root
    ], out = [];
    let at = 0;
    while(at < queue.length){
        const end = queue.length, row = [];
        while(at < end){
            const n = map.get(queue[at++]);
            row.push(n.value);
            if (n.left !== null) queue.push(n.left);
            if (n.right !== null) queue.push(n.right);
        }
        out.push(row);
    }
    return out;
}

const implementation = (t)=>levels(t).map((row, depth)=>depth % 2 ? row.slice().reverse() : row);
export function solve(data: unknown): unknown { return implementation(data); }
