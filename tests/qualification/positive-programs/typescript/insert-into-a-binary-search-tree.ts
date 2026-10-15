// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
function insert(t, value) {
    const nodes = t.nodes.map((n)=>({
            ...n
        })), map = new Map(nodes.map((n)=>[
            n.id,
            n
        ]));
    let id = 0;
    while(map.has(id))id++;
    const fresh = {
        id,
        value,
        left: null,
        right: null
    };
    nodes.push(fresh);
    if (t.root === null) return {
        root: id,
        nodes
    };
    let at = t.root;
    while(true){
        const n = map.get(at), side = value < n.value ? "left" : "right";
        if (n[side] === null) {
            n[side] = id;
            break;
        }
        at = n[side];
    }
    return {
        root: t.root,
        nodes
    };
}

const implementation = ({ tree, value })=>insert(tree, value);
export function solve(data: unknown): unknown { return implementation(data); }
