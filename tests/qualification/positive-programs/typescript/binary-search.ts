// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.
function ordinarySearch(a, target) {
    let low = 0, high = a.length - 1;
    while(low <= high){
        const middle = Math.floor((low + high) / 2);
        if (a[middle] === target) return middle;
        if (a[middle] < target) low = middle + 1;
        else high = middle - 1;
    }
    return -1;
}

const implementation = ({ values, target })=>ordinarySearch(values, target);
export function solve(data: unknown): unknown { return implementation(data); }
