// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function parentheses(s) {
    let low = 0, high = 0;
    for (const c of s){
        if (c === "(") {
            low++;
            high++;
        } else if (c === ")") {
            low = Math.max(0, low - 1);
            high--;
        } else {
            low = Math.max(0, low - 1);
            high++;
        }
        if (high < 0) return false;
    }
    return low === 0;
}

const implementation = (d)=>parentheses(d.s);
export function solve(data: unknown): unknown { return implementation(data); }
