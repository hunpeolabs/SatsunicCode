// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function sources(d) {
    const incoming = new Set(d.edges.map(([, v])=>v));
    return Array.from({
        length: d.n
    }, (_, i)=>i).filter((i)=>!incoming.has(i));
}

const implementation = sources;
export function solve(data: unknown): unknown { return implementation(data); }
