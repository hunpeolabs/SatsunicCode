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

const div = (a, b)=>rat(a.n * b.d, a.d * b.n);

const jsonRat = (a)=>({
        numerator: String(a.n),
        denominator: String(a.d)
    });

function divideReference(d) {
    const names = [
        ...new Set(d.equations.flatMap((e)=>[
                e.a,
                e.b
            ]))
    ], ids = new Map(names.map((v, i)=>[
            v,
            i
        ])), parent = names.map((_, i)=>i), weight = names.map(()=>rat(1n));
    const find = (x)=>{
        let w = rat(1n);
        while(parent[x] !== x){
            w = mul(w, weight[x]);
            x = parent[x];
        }
        return [
            x,
            w
        ];
    };
    for (const e of d.equations){
        const [a, wa] = find(ids.get(e.a)), [b, wb] = find(ids.get(e.b));
        if (a !== b) {
            parent[a] = b;
            weight[a] = div(mul(rat(BigInt(e.ratio.numerator), BigInt(e.ratio.denominator)), wb), wa);
        }
    }
    return d.queries.map(([a, b])=>{
        if (!ids.has(a) || !ids.has(b)) return null;
        const [x, wa] = find(ids.get(a)), [y, wb] = find(ids.get(b));
        return x === y ? jsonRat(div(wa, wb)) : null;
    });
}

const implementation = divideReference;
export function solve(data: unknown): unknown { return implementation(data); }
