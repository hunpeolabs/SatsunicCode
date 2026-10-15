// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b })=>{
        let previous = Array.from({
            length: b.length + 1
        }, (_, j)=>j);
        for(let i = 1; i <= a.length; i++){
            const next = Array(b.length + 1).fill(0);
            next[0] = i;
            for(let j = 1; j <= b.length; j++)next[j] = Math.min(previous[j] + 1, next[j - 1] + 1, previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
            previous = next;
        }
        return previous[b.length];
    };
export function solve(data: unknown): unknown { return implementation(data); }
