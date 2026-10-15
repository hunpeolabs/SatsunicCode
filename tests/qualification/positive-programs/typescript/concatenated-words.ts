// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ words })=>{
        const dictionary = new Set(words);
        return words.filter((word)=>{
            const parts = Array(word.length + 1).fill(-Infinity);
            parts[0] = 0;
            for(let end = 1; end <= word.length; end++)for(let start = 0; start < end; start++)if (Number.isFinite(parts[start]) && dictionary.has(word.slice(start, end))) parts[end] = Math.max(parts[end], parts[start] + 1);
            return parts[word.length] >= 2;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
