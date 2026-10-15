// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

const implementation = ({ tree, p, q })=>{
        const map = mapTree(tree), low = Math.min(map.get(p).value, map.get(q).value), high = Math.max(map.get(p).value, map.get(q).value);
        let at = tree.root;
        while(true){
            const n = map.get(at);
            if (n.value > high) at = n.left;
            else if (n.value < low) at = n.right;
            else return at;
        }
    };
export function solve(data: unknown): unknown { return implementation(data); }
