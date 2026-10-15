// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

const implementation = (t)=>{
        const map = mapTree(t), stack = [];
        let at = t.root, previous, best = Infinity;
        while(at !== null || stack.length){
            while(at !== null){
                stack.push(at);
                at = map.get(at).left;
            }
            const n = map.get(stack.pop());
            if (previous !== undefined) best = Math.min(best, n.value - previous);
            previous = n.value;
            at = n.right;
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
