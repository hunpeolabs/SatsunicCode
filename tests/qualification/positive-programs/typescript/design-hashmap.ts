// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const map = new Map();
        return operations.map((o)=>{
            if (o.op === "get") return map.get(o.key) ?? null;
            if (o.op === "put") map.set(o.key, o.value);
            else map.delete(o.key);
            return null;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
