// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
function bigGcd(a, b) {
    if (a < 0n) a = -a;
    if (b < 0n) b = -b;
    while(b)[a, b] = [
        b,
        a % b
    ];
    return a;
}

function fraction(n, d) {
    const g = bigGcd(n, d);
    return {
        n: n / g,
        d: d / g
    };
}

const fractionJson = (x)=>({
        numerator: x.n.toString(),
        denominator: x.d.toString()
    });

const implementation = ({ n, k, maxPts })=>{
        if (!k || n >= k + maxPts - 1) return fractionJson({
            n: 1n,
            d: 1n
        });
        if (n < k) return fractionJson({
            n: 0n,
            d: 1n
        });
        const denominator = BigInt(maxPts) ** BigInt(k), mass = Array(k + maxPts).fill(0n);
        mass[0] = denominator;
        let window = denominator, answer = 0n;
        for(let score = 1; score < mass.length; score++){
            if (window % BigInt(maxPts)) throw Error("NONINTEGER_PROBABILITY_MASS");
            mass[score] = window / BigInt(maxPts);
            if (score < k) window += mass[score];
            else if (score <= n) answer += mass[score];
            const expired = score - maxPts;
            if (expired >= 0 && expired < k) window -= mass[expired];
        }
        return fractionJson(fraction(answer, denominator));
    };
export function solve(data: unknown): unknown { return implementation(data); }
