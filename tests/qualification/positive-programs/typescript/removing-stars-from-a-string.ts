// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        const stack = [];
        for (const c of text)if (c === "*") stack.pop();
        else stack.push(c);
        return stack.join("");
    };
export function solve(data: unknown): unknown { return implementation(data); }
