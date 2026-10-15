// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
function bucketPacking(values, k) {
    if (values.length < k || !values.length) return false;
    const total = values.reduce((a, b)=>a + b, 0);
    if (total % k) return false;
    const target = total / k, ordered = [
        ...values
    ].sort((a, b)=>b - a);
    if (ordered[0] > target) return false;
    const buckets = Array(k).fill(0);
    function visit(index) {
        if (index === ordered.length) return true;
        const seen = new Set();
        for(let b = 0; b < k; b++){
            const sum = buckets[b];
            if (seen.has(sum) || sum + ordered[index] > target) continue;
            seen.add(sum);
            buckets[b] = sum + ordered[index];
            if (visit(index + 1)) return true;
            buckets[b] = sum;
        }
        return false;
    }
    return visit(0);
}

const implementation = ({ values, k })=>bucketPacking(values, k);
export function solve(data: unknown): unknown { return implementation(data); }
