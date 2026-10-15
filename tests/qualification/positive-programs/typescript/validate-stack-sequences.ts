// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ pushed, popped })=>{
        const stack = [];
        let cursor = 0;
        for (const value of pushed){
            stack.push(value);
            while(stack.length && stack.at(-1) === popped[cursor]){
                stack.pop();
                cursor++;
            }
        }
        return cursor === popped.length;
    };
export function solve(data: unknown): unknown { return implementation(data); }
