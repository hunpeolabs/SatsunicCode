// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function reverseInteger(x) {
    const sign = x < 0 ? -1 : 1, limit = sign < 0 ? 2147483648 : 2147483647;
    let remain = Math.abs(x), out = 0;
    while(remain){
        const digit = remain % 10;
        if (out > Math.floor((limit - digit) / 10)) return 0;
        out = out * 10 + digit;
        remain = Math.floor(remain / 10);
    }
    return sign * out;
}

const implementation = (d)=>reverseInteger(d.x);
export function solve(data: unknown): unknown { return implementation(data); }
