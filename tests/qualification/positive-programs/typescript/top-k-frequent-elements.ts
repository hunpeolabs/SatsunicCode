// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, k })=>{
        const c = new Map();
        for (const v of a)c.set(v, (c.get(v) ?? 0) + 1);
        return [
            ...c.keys()
        ].sort((x, y)=>c.get(y) - c.get(x) || x - y).slice(0, k);
    };
export function solve(data: unknown): unknown { return implementation(data); }
