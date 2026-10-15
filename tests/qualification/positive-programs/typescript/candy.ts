// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function candy(a) {
    const left = Array(a.length).fill(1);
    for(let i = 1; i < a.length; i++)if (a[i] > a[i - 1]) left[i] = left[i - 1] + 1;
    let right = 1, sum = 0;
    for(let i = a.length - 1; i >= 0; i--){
        if (i < a.length - 1 && a[i] > a[i + 1]) right++;
        else right = 1;
        sum += Math.max(left[i], right);
    }
    return sum;
}

const implementation = (d)=>candy(d.values);
export function solve(data: unknown): unknown { return implementation(data); }
