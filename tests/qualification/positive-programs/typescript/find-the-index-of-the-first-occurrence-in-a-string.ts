// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, needle })=>{
        if (!needle) return 0;
        const prefix = Array(needle.length).fill(0);
        for(let i = 1, j = 0; i < needle.length; i++){
            while(j && needle[i] !== needle[j])j = prefix[j - 1];
            if (needle[i] === needle[j]) j++;
            prefix[i] = j;
        }
        for(let i = 0, j = 0; i < text.length; i++){
            while(j && text[i] !== needle[j])j = prefix[j - 1];
            if (text[i] === needle[j]) j++;
            if (j === needle.length) return i - j + 1;
        }
        return -1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
