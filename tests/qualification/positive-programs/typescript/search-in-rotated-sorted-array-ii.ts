// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.
function rotatedSearch(a, target, duplicates) {
    let low = 0, high = a.length - 1;
    while(low <= high){
        const middle = Math.floor((low + high) / 2);
        if (a[middle] === target) return middle;
        if (duplicates && a[low] === a[middle] && a[middle] === a[high]) {
            low++;
            high--;
            continue;
        }
        if (a[low] <= a[middle]) {
            if (a[low] <= target && target < a[middle]) high = middle - 1;
            else low = middle + 1;
        } else {
            if (a[middle] < target && target <= a[high]) low = middle + 1;
            else high = middle - 1;
        }
    }
    return -1;
}

const implementation = ({ values, target })=>rotatedSearch(values, target, true) >= 0;
export function solve(data: unknown): unknown { return implementation(data); }
