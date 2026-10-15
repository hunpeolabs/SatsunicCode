// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, queries })=>{
        const stack = [], next = new Map();
        for (const v of a){
            while(stack.length && stack.at(-1) < v)next.set(stack.pop(), v);
            stack.push(v);
        }
        return queries.map((v)=>next.get(v) ?? null);
    };
export function solve(data: unknown): unknown { return implementation(data); }
