// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

const implementation = (t)=>{
        if (t.root === null) return 0;
        const map = mapTree(t), stack = [
            [
                t.root,
                1
            ]
        ];
        let best = 0;
        while(stack.length){
            const [at, depth] = stack.pop(), n = map.get(at);
            best = Math.max(best, depth);
            if (n.left !== null) stack.push([
                n.left,
                depth + 1
            ]);
            if (n.right !== null) stack.push([
                n.right,
                depth + 1
            ]);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
