// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.
function lowerBound(a, target, strict = false) {
    let low = 0, high = a.length;
    while(low < high){
        const middle = Math.floor((low + high) / 2);
        if (a[middle] < target || strict && a[middle] === target) low = middle + 1;
        else high = middle;
    }
    return low;
}

const implementation = ({ values, target })=>lowerBound(values, target);
export function solve(data: unknown): unknown { return implementation(data); }
