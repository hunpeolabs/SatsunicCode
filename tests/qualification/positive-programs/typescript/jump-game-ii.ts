// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function minJumps(a) {
    if (a.length === 1) return 0;
    let far = 0, end = 0, steps = 0;
    for(let i = 0; i < a.length - 1; i++){
        if (i > far) return -1;
        far = Math.max(far, i + a[i]);
        if (i === end) {
            if (far === end) return -1;
            steps++;
            end = far;
            if (end >= a.length - 1) return steps;
        }
    }
    return -1;
}

const implementation = (d)=>minJumps(d.jumps);
export function solve(data: unknown): unknown { return implementation(data); }
