// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        let count = 0;
        for(let center = 0; center < text.length; center++)for (const offset of [
            0,
            1
        ]){
            let l = center, r = center + offset;
            while(l >= 0 && r < text.length && text[l--] === text[r++])count++;
        }
        return count;
    };
export function solve(data: unknown): unknown { return implementation(data); }
