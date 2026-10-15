// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function alienGraph(words) {
    const a = new Map();
    for (const w of words)for (const c of w)if (!a.has(c)) a.set(c, new Set());
    for(let i = 1; i < words.length; i++){
        const x = words[i - 1], y = words[i];
        let j = 0;
        while(j < Math.min(x.length, y.length) && x[j] === y[j])j++;
        if (j === y.length && x.length > y.length) return {
            a,
            invalid: true
        };
        if (j < Math.min(x.length, y.length)) a.get(x[j]).add(y[j]);
    }
    return {
        a,
        invalid: false
    };
}

function alien(words) {
    const { a, invalid } = alienGraph(words);
    if (invalid) return "";
    const degree = new Map([
        ...a.keys()
    ].map((c)=>[
            c,
            0
        ]));
    for (const vs of a.values())for (const c of vs)degree.set(c, degree.get(c) + 1);
    const q = [
        ...degree
    ].filter(([, d])=>d === 0).map(([c])=>c).sort();
    let out = "";
    while(q.length){
        const c = q.shift();
        out += c;
        for (const v of a.get(c)){
            degree.set(v, degree.get(v) - 1);
            if (degree.get(v) === 0) {
                q.push(v);
                q.sort();
            }
        }
    }
    return out.length === a.size ? out : "";
}

const implementation = (d)=>alien(d.words);
export function solve(data: unknown): unknown { return implementation(data); }
