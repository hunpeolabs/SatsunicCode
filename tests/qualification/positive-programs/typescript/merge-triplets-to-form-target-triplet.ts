// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function mergeTriplets(d) {
    const covered = [
        false,
        false,
        false
    ];
    for (const x of d.triplets)if (x.every((v, i)=>v <= d.target[i])) x.forEach((v, i)=>{
        if (v === d.target[i]) covered[i] = true;
    });
    return covered.every(Boolean);
}

const implementation = mergeTriplets;
export function solve(data: unknown): unknown { return implementation(data); }
