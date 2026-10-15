// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function heights(t) {
    const map = mapTree(t), height = new Map();
    if (t.root === null) return height;
    const stack = [
        [
            t.root,
            false
        ]
    ];
    while(stack.length){
        const [at, done] = stack.pop(), n = map.get(at);
        if (done) height.set(at, 1 + Math.max(n.left === null ? 0 : height.get(n.left), n.right === null ? 0 : height.get(n.right)));
        else {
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
    return height;
}

const implementation = (t)=>{
        const h = heights(t);
        let diameter = 0;
        for (const n of t.nodes)diameter = Math.max(diameter, (n.left === null ? 0 : h.get(n.left)) + (n.right === null ? 0 : h.get(n.right)));
        return diameter;
    };
export function solve(data: unknown): unknown { return implementation(data); }
