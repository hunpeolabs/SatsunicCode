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

const implementation = ({ values })=>values.length < 2 ? values[0] ?? 0 : Math.max(linearRob(values.slice(0, -1)), linearRob(values.slice(1)));
export function solve(data: unknown): unknown { return implementation(data); }
