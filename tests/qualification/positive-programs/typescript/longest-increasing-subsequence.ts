// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
function tails(a, equalAllowed) {
    const out = [], lengths = [];
    for (const v of a){
        let low = 0, high = out.length;
        while(low < high){
            const mid = Math.floor((low + high) / 2);
            if (equalAllowed ? out[mid] <= v : out[mid] < v) low = mid + 1;
            else high = mid;
        }
        out[low] = v;
        lengths.push(low + 1);
    }
    return {
        length: out.length,
        lengths
    };
}

const implementation = ({ values })=>tails(values, false).length;
export function solve(data: unknown): unknown { return implementation(data); }
