// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.
function cloneReference(input) {
    if (input.start === null) return {
        start: null,
        nodes: []
    };
    const sources = new Map(input.nodes.map((n)=>[
            n.id,
            {
                id: n.id,
                value: n.value,
                neighbors: []
            }
        ]));
    for (const n of input.nodes)sources.get(n.id).neighbors = n.neighbors.map((id)=>sources.get(id));
    const first = sources.get(input.start), clones = new Map([
        [
            first,
            {
                id: first.id,
                value: first.value,
                neighbors: []
            }
        ]
    ]), queue = [
        first
    ];
    for(let at = 0; at < queue.length; at++){
        const source = queue[at], fresh = clones.get(source);
        for (const next of source.neighbors){
            if (!clones.has(next)) {
                clones.set(next, {
                    id: next.id,
                    value: next.value,
                    neighbors: []
                });
                queue.push(next);
            }
            fresh.neighbors.push(clones.get(next));
        }
    }
    for (const [source, fresh] of clones){
        if (source === fresh || sources.get(fresh.id) === fresh) throw Error("CLONE_ALIAS_SOURCE");
        for (const next of fresh.neighbors)if (clones.get(sources.get(next.id)) !== next) throw Error("CLONE_INTERNAL_ALIAS");
    }
    return {
        start: input.start,
        nodes: [
            ...clones.values()
        ].map((n)=>({
                id: n.id,
                value: n.value,
                neighbors: n.neighbors.map((w)=>w.id)
            })).sort((a, b)=>a.id - b.id)
    };
}

const implementation = cloneReference;
export function solve(data: unknown): unknown { return implementation(data); }
