// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
function linearRob(a) {
    let two = 0, one = 0;
    for (const v of a)[two, one] = [
        one,
        Math.max(one, two + v)
    ];
    return one;
}

const implementation = ({ values })=>{
        const earned = Array(10001).fill(0);
        for (const v of values)earned[v] = earned[v] + v;
        return linearRob(earned);
    };
export function solve(data: unknown): unknown { return implementation(data); }
