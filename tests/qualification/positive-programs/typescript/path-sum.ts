// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

const implementation = ({ tree, target })=>{
        if (tree.root === null) return false;
        const map = mapTree(tree), stack = [
            [
                tree.root,
                0
            ]
        ];
        while(stack.length){
            const [at, sum] = stack.pop(), n = map.get(at), next = sum + n.value;
            if (n.left === null && n.right === null && next === target) return true;
            if (n.left !== null) stack.push([
                n.left,
                next
            ]);
            if (n.right !== null) stack.push([
                n.right,
                next
            ]);
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
