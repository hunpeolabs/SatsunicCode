// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function addBinary(a, b) {
    let i = a.length - 1, j = b.length - 1, carry = 0;
    const out = [];
    while(i >= 0 || j >= 0 || carry){
        const sum = (i >= 0 ? Number(a[i--]) : 0) + (j >= 0 ? Number(b[j--]) : 0) + carry;
        out.push(String(sum % 2));
        carry = Math.floor(sum / 2);
    }
    return out.reverse().join("");
}

const implementation = (d)=>addBinary(d.a, d.b);
export function solve(data: unknown): unknown { return implementation(data); }
