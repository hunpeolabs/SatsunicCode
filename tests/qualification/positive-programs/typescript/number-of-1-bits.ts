// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function ones(n) {
    let bits = BigInt(n), count = 0;
    while(bits){
        bits &= bits - 1n;
        count++;
    }
    return count;
}

const implementation = (d)=>ones(d.n);
export function solve(data: unknown): unknown { return implementation(data); }
