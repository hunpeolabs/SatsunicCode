// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        let result = 0;
        for(let c = 97; c < 123; c++){
            const s = String.fromCharCode(c), left = text.indexOf(s), right = text.lastIndexOf(s);
            if (left >= 0 && right > left) result += new Set(text.slice(left + 1, right)).size;
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
