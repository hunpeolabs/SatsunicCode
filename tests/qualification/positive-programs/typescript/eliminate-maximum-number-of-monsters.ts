// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function monsters(d) {
    const deadline = d.dist.map((x, i)=>Number((BigInt(x) - 1n) / BigInt(d.speed[i]))).sort((a, b)=>a - b);
    for(let i = 0; i < deadline.length; i++)if (deadline[i] < i) return i;
    return deadline.length;
}

const implementation = monsters;
export function solve(data: unknown): unknown { return implementation(data); }
