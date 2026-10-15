// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function bitSum(a, b) {
    let x = a >>> 0, y = b >>> 0;
    while(y){
        const carry = (x & y) << 1 >>> 0;
        x = (x ^ y) >>> 0;
        y = carry;
    }
    return x >= 2147483648 ? x - 4294967296 : x;
}

const implementation = (d)=>bitSum(d.a, d.b);
export function solve(data: unknown): unknown { return implementation(data); }
