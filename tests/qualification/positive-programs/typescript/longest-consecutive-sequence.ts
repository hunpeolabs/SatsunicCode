// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>{
        const s = new Set(a);
        let best = 0;
        for (const v of s)if (!s.has(v - 1)) {
            let end = v;
            while(s.has(end))end++;
            best = Math.max(best, end - v);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
