// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.
const palindrome = (s)=>{
    for(let i = 0, j = s.length - 1; i < j; i++, j--)if (s[i] !== s[j]) return false;
    return true;
};

const implementation = ({ text })=>{
        const size = 1 << text.length, best = new Uint8Array(size);
        for(let mask = 1; mask < size; mask++){
            let s = "";
            for(let i = 0; i < text.length; i++)if (mask & 1 << i) s += text[i];
            if (palindrome(s)) best[mask] = s.length;
            for(let i = 0; i < text.length; i++)if (mask & 1 << i) best[mask] = Math.max(best[mask], best[mask ^ 1 << i]);
        }
        let result = 0;
        for(let mask = 0; mask < size; mask++)result = Math.max(result, best[mask] * best[size - 1 ^ mask]);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
