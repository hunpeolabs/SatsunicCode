// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ prices })=>{
        const stack = [];
        return prices.map((price)=>{
            let span = 1;
            while(stack.length && stack.at(-1).price <= price)span += stack.pop().span;
            stack.push({
                price,
                span
            });
            return span;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
