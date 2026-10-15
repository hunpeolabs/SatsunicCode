// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b })=>{
        let prev = Array(b.length + 1).fill(0);
        for (const x of a){
            const next = Array(b.length + 1).fill(0);
            for(let j = 1; j <= b.length; j++)next[j] = x === b[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], next[j - 1]);
            prev = next;
        }
        return prev[b.length];
    };
export function solve(data: unknown): unknown { return implementation(data); }
