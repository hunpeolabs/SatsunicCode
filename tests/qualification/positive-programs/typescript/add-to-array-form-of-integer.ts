// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function addDigits(d) {
    const out = [];
    let i = d.digits.length - 1, j = d.k.length - 1, carry = 0;
    while(i >= 0 || j >= 0 || carry){
        const sum = (i >= 0 ? d.digits[i--] : 0) + (j >= 0 ? Number(d.k[j--]) : 0) + carry;
        out.push(sum % 10);
        carry = Math.floor(sum / 10);
    }
    return out.reverse();
}

const implementation = addDigits;
export function solve(data: unknown): unknown { return implementation(data); }
