// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function senate(s) {
    const r = [], d = [];
    [
        ...s
    ].forEach((v, i)=>(v === "R" ? r : d).push(i));
    let ri = 0, di = 0;
    while(ri < r.length && di < d.length){
        const x = r[ri++], y = d[di++];
        (x < y ? r : d).push(Math.min(x, y) + s.length);
    }
    return ri < r.length ? "Radiant" : "Dire";
}

const implementation = (d)=>senate(d.senate);
export function solve(data: unknown): unknown { return implementation(data); }
