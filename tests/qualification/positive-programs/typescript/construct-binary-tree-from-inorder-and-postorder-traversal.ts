// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
function construct(data, post = false) {
    const sequence = post ? data.postorder : data.preorder, positions = new Map(data.inorder.map((v, i)=>[
            v,
            i
        ]));
    const nodes = [];
    let cursor = post ? sequence.length - 1 : 0;
    function build(low, high) {
        if (low > high) return null;
        if (cursor < 0 || cursor >= sequence.length) throw Error("TRAVERSAL_MISMATCH");
        const v = sequence[cursor];
        cursor += post ? -1 : 1;
        const index = positions.get(v);
        if (index < low || index > high) throw Error("TRAVERSAL_MISMATCH");
        const n = {
            id: nodes.length,
            value: v,
            left: null,
            right: null
        };
        nodes.push(n);
        if (post) {
            n.right = build(index + 1, high);
            n.left = build(low, index - 1);
        } else {
            n.left = build(low, index - 1);
            n.right = build(index + 1, high);
        }
        return n.id;
    }
    return {
        root: build(0, sequence.length - 1),
        nodes
    };
}

const implementation = (d)=>construct(d, true);
export function solve(data: unknown): unknown { return implementation(data); }
