// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function walk(t, order) {
    const out = [], map = mapTree(t);
    if (t.root === null) return out;
    const stack = [
        [
            t.root,
            false
        ]
    ];
    while(stack.length){
        const [at, emit] = stack.pop(), n = map.get(at);
        if (emit) {
            out.push(n.value);
            continue;
        }
        if (order === "pre") {
            if (n.right !== null) stack.push([
                n.right,
                false
            ]);
            if (n.left !== null) stack.push([
                n.left,
                false
            ]);
            stack.push([
                at,
                true
            ]);
        } else if (order === "in") {
            if (n.right !== null) stack.push([
                n.right,
                false
            ]);
            stack.push([
                at,
                true
            ]);
            if (n.left !== null) stack.push([
                n.left,
                false
            ]);
        } else {
            stack.push([
                at,
                true
            ]);
            if (n.right !== null) stack.push([
                n.right,
                false
            ]);
            if (n.left !== null) stack.push([
                n.left,
                false
            ]);
        }
    }
    return out;
}

const implementation = (t)=>walk(t, "post");
export function solve(data: unknown): unknown { return implementation(data); }
