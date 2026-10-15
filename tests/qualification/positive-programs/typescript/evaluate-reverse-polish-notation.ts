// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.
const canonicalNumber = /^(?:0|-?[1-9][0-9]*)$/;

const implementation = ({ tokens })=>{
        const stack = [];
        for (const token of tokens){
            if (canonicalNumber.test(token)) stack.push(Number(token));
            else {
                const right = stack.pop(), left = stack.pop();
                stack.push(token === "+" ? left + right : token === "-" ? left - right : token === "*" ? left * right : Math.trunc(left / right));
            }
        }
        return stack[0];
    };
export function solve(data: unknown): unknown { return implementation(data); }
