// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function canJump(a) {
    let reach = 0;
    for(let i = 0; i < a.length; i++){
        if (i > reach) return false;
        reach = Math.max(reach, i + a[i]);
        if (reach >= a.length - 1) return true;
    }
    return false;
}

const implementation = (d)=>canJump(d.jumps);
export function solve(data: unknown): unknown { return implementation(data); }
