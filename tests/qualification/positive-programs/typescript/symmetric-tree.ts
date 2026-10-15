// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

const implementation = (t)=>{
        if (t.root === null) return true;
        const map = mapTree(t), root = map.get(t.root), pairs = [
            [
                root.left,
                root.right
            ]
        ];
        for(let at = 0; at < pairs.length; at++){
            const [x, y] = pairs[at];
            if (x === null || y === null) {
                if (x !== y) return false;
                continue;
            }
            const a = map.get(x), b = map.get(y);
            if (a.value !== b.value) return false;
            pairs.push([
                a.left,
                b.right
            ], [
                a.right,
                b.left
            ]);
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
