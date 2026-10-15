// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function reverseBits(n) {
    let x = BigInt(n), out = 0n;
    for(let i = 0; i < 32; i++){
        out = out << 1n | x & 1n;
        x >>= 1n;
    }
    return Number(out);
}

const implementation = (d)=>reverseBits(d.n);
export function solve(data: unknown): unknown { return implementation(data); }
