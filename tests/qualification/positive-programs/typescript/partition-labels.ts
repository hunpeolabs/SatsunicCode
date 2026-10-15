// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function partition(s) {
    const last = new Map();
    for(let i = 0; i < s.length; i++)last.set(s[i], i);
    const out = [];
    let end = 0, start = 0;
    for(let i = 0; i < s.length; i++){
        end = Math.max(end, last.get(s[i]));
        if (i === end) {
            out.push(end - start + 1);
            start = i + 1;
        }
    }
    return out;
}

const implementation = (d)=>partition(d.s);
export function solve(data: unknown): unknown { return implementation(data); }
