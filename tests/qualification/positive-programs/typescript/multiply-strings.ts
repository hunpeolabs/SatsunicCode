// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
function digitProduct(a, b, carry = true) {
    const digits = Array(a.length + b.length).fill(0);
    for(let i = 0; i < a.length; i++)for(let j = 0; j < b.length; j++)digits[i + j + 1] = digits[i + j + 1] + Number(a[i]) * Number(b[j]);
    for(let i = digits.length - 1; i > 0; i--){
        if (carry) digits[i - 1] = digits[i - 1] + Math.floor(digits[i] / 10);
        digits[i] = digits[i] % 10;
    }
    return digits.join("").replace(/^0+(?=\d)/, "");
}

const implementation = ({ a, b })=>digitProduct(a, b);
export function solve(data: unknown): unknown { return implementation(data); }
