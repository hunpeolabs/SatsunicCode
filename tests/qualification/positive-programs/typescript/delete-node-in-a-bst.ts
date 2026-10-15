// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ tree, key })=>{
        const nodes = tree.nodes.map((n)=>({
                ...n
            })), map = new Map(nodes.map((n)=>[
                n.id,
                n
            ]));
        let root = tree.root, at = root, parent, side = "left";
        while(at !== null && map.get(at).value !== key){
            parent = map.get(at);
            side = key < parent.value ? "left" : "right";
            at = parent[side];
        }
        if (at === null) return {
            root,
            nodes
        };
        const n = map.get(at);
        if (n.left !== null && n.right !== null) {
            let successorParent = n, successorId = n.right, successorSide = "right";
            while(map.get(successorId).left !== null){
                successorParent = map.get(successorId);
                successorId = successorParent.left;
                successorSide = "left";
            }
            const successor = map.get(successorId);
            n.value = successor.value;
            successorParent[successorSide] = successor.right;
            map.delete(successorId);
        } else {
            const replacement = n.left ?? n.right;
            if (parent) parent[side] = replacement;
            else root = replacement;
            map.delete(n.id);
        }
        return {
            root,
            nodes: [
                ...map.values()
            ]
        };
    };
export function solve(data: unknown): unknown { return implementation(data); }
