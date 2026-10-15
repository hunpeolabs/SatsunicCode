// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function sameAt(a, ar, b, br) {
    const am = mapTree(a), bm = mapTree(b), stack = [
        [
            ar,
            br
        ]
    ];
    while(stack.length){
        const [x, y] = stack.pop();
        if (x === null || y === null) {
            if (x !== y) return false;
            continue;
        }
        const an = am.get(x), bn = bm.get(y);
        if (an.value !== bn.value) return false;
        stack.push([
            an.left,
            bn.left
        ], [
            an.right,
            bn.right
        ]);
    }
    return true;
}

const implementation = ({ a, b })=>sameAt(a, a.root, b, b.root);
export function solve(data: unknown): unknown { return implementation(data); }
