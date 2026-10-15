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

const implementation = ({ values })=>linearRob(values);
export function solve(data) { return implementation(data); }
