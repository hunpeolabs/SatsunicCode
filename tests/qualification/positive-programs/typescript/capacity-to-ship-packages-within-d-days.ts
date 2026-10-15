// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.
function capacitySearch(a, groups) {
    let low = Math.max(...a), high = a.reduce((s, v)=>s + v, 0);
    while(low < high){
        const capacity = Math.floor((low + high) / 2);
        let used = 1, sum = 0;
        for (const value of a){
            if (sum + value > capacity) {
                used++;
                sum = 0;
            }
            sum += value;
        }
        if (used <= groups) high = capacity;
        else low = capacity + 1;
    }
    return low;
}

const implementation = ({ weights, days })=>capacitySearch(weights, days);
export function solve(data: unknown): unknown { return implementation(data); }
