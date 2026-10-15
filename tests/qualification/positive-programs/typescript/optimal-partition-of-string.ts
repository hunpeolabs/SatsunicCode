// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        let count = 0;
        const seen = new Set();
        for (const c of text){
            if (!seen.size) count++;
            else if (seen.has(c)) {
                count++;
                seen.clear();
            }
            seen.add(c);
        }
        return count;
    };
export function solve(data: unknown): unknown { return implementation(data); }
