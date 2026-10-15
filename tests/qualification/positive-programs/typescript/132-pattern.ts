// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const pending = [];
        let middle = -Infinity;
        for(let i = values.length - 1; i >= 0; i--){
            const value = values[i];
            if (value < middle) return true;
            while(pending.length && pending.at(-1) < value)middle = pending.pop();
            pending.push(value);
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
