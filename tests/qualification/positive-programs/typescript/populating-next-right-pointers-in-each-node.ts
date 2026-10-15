// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ root, nodes })=>{
        if (root === null) return [];
        const byId = new Map(nodes.map((node)=>[
                node.id,
                node
            ])), next = new Map([
            [
                root,
                null
            ]
        ]);
        let level = root;
        while(level !== null && byId.get(level).left !== null){
            for(let at = level; at !== null; at = next.get(at) ?? null){
                const node = byId.get(at), rightParent = next.get(at) ?? null;
                next.set(node.left, node.right);
                next.set(node.right, rightParent === null ? null : byId.get(rightParent).left);
            }
            level = byId.get(level).left;
        }
        return nodes.map((node)=>({
                id: node.id,
                next: next.get(node.id) ?? null
            })).sort((a, b)=>a.id - b.id);
    };
export function solve(data: unknown): unknown { return implementation(data); }
