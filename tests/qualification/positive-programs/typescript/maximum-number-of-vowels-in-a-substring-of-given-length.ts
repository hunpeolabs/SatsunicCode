// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.
const vowel = (c)=>"aeiou".includes(c);

const implementation = ({ text, k })=>{
        if (k > text.length) return 0;
        let count = 0, best = 0;
        for(let i = 0; i < text.length; i++){
            if (vowel(text[i])) count++;
            if (i >= k && vowel(text[i - k])) count--;
            if (i >= k - 1) best = Math.max(best, count);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
