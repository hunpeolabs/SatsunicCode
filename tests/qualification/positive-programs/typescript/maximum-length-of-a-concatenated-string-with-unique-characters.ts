// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ words })=>{
        const valid = [];
        for (const word of words){
            let mask = 0, ok = true;
            for (const c of word){
                const bit = 1 << c.charCodeAt(0) - 97;
                if (mask & bit) {
                    ok = false;
                    break;
                }
                mask |= bit;
            }
            if (ok && word.length) valid.push({
                mask,
                length: word.length
            });
        }
        let best = 0;
        function visit(i, mask, length) {
            best = Math.max(best, length);
            for(let next = i; next < valid.length; next++)if (!(mask & valid[next].mask)) visit(next + 1, mask | valid[next].mask, length + valid[next].length);
        }
        visit(0, 0, 0);
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
