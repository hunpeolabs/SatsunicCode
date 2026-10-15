// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b })=>{
        const counts = new Int32Array(26);
        for (const c of a){
            const i = c.charCodeAt(0) - 97;
            counts[i] = counts[i] + 1;
        }
        for (const c of b){
            const i = c.charCodeAt(0) - 97;
            counts[i] = counts[i] - 1;
        }
        return counts.every((n)=>n === 0);
    };
export function solve(data: unknown): unknown { return implementation(data); }
