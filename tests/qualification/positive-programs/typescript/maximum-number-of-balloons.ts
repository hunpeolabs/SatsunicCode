// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        const c = new Map();
        for (const v of text)c.set(v, (c.get(v) ?? 0) + 1);
        return Math.min(c.get("b") ?? 0, c.get("a") ?? 0, c.get("n") ?? 0, Math.floor((c.get("l") ?? 0) / 2), Math.floor((c.get("o") ?? 0) / 2));
    };
export function solve(data: unknown): unknown { return implementation(data); }
