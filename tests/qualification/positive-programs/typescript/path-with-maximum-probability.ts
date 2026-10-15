// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
const gcd = (a, b)=>{
    while(b){
        [a, b] = [
            b,
            a % b
        ];
    }
    return a;
};

function rat(n, d = 1n) {
    const g = gcd(n, d);
    return {
        n: n / g,
        d: d / g
    };
}

const mul = (a, b)=>rat(a.n * b.n, a.d * b.d);

const compare = (a, b)=>a.n * b.d - b.n * a.d;

const jsonRat = (a)=>({
        numerator: String(a.n),
        denominator: String(a.d)
    });

function probability(d) {
    const best = Array.from({
        length: d.n
    }, ()=>rat(0n)), used = Array(d.n).fill(false), a = Array.from({
        length: d.n
    }, ()=>[]);
    for (const [u, v, n, q] of d.edges){
        const p = rat(BigInt(n), BigInt(q));
        a[u].push([
            v,
            p
        ]);
        a[v].push([
            u,
            p
        ]);
    }
    best[d.start] = rat(1n);
    for(let i = 0; i < d.n; i++){
        let next = -1;
        for(let v = 0; v < d.n; v++)if (!used[v] && (next === -1 || compare(best[v], best[next]) > 0n)) next = v;
        used[next] = true;
        for (const [v, p] of a[next])if (!used[v]) {
            const candidate = mul(best[next], p);
            if (compare(candidate, best[v]) > 0n) best[v] = candidate;
        }
    }
    return jsonRat(best[d.end]);
}

const implementation = probability;
export function solve(data: unknown): unknown { return implementation(data); }
