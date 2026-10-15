// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ dna })=>{
        const seen = new Set(), repeat = new Set();
        for(let i = 0; i + 10 <= dna.length; i++){
            const s = dna.slice(i, i + 10);
            if (seen.has(s)) repeat.add(s);
            seen.add(s);
        }
        return [
            ...repeat
        ].sort();
    };
export function solve(data: unknown): unknown { return implementation(data); }
