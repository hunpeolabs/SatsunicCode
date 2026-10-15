// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
const bigGcd = (a, b)=>{
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while(b)[a, b] = [
        b,
        a % b
    ];
    return a;
};

function rational(numerator, denominator) {
    if (denominator < 0n) {
        numerator = -numerator;
        denominator = -denominator;
    }
    const divisor = bigGcd(numerator, denominator);
    return {
        numerator: (numerator / divisor).toString(),
        denominator: (denominator / divisor).toString()
    };
}

function bigPower(base, exponent) {
    let result = 1n;
    while(exponent){
        if (exponent % 2) result *= base;
        base *= base;
        exponent = Math.floor(exponent / 2);
    }
    return result;
}

const implementation = ({ numerator, denominator, exponent })=>{
        const divisor = bigGcd(BigInt(numerator), BigInt(denominator)), n = bigPower(BigInt(numerator) / divisor, Math.abs(exponent)), d = bigPower(BigInt(denominator) / divisor, Math.abs(exponent));
        return exponent < 0 ? rational(d, n) : rational(n, d);
    };
export function solve(data: unknown): unknown { return implementation(data); }
