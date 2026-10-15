// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ words, order })=>{
        const rank = new Map([
            ...order
        ].map((c, i)=>[
                c,
                i
            ]));
        for(let i = 1; i < words.length; i++){
            const a = words[i - 1], b = words[i];
            let j = 0;
            while(j < a.length && j < b.length && a[j] === b[j])j++;
            if (j === b.length && a.length > b.length) return false;
            if (j < a.length && j < b.length && rank.get(a[j]) > rank.get(b[j])) return false;
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
