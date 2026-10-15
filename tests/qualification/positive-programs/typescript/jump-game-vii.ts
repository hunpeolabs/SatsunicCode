// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function jumpSeven(d) {
    const reachable = Array(d.s.length).fill(false);
    reachable[0] = true;
    let active = 0;
    for(let i = 1; i < d.s.length; i++){
        if (i - d.minJump >= 0) active += reachable[i - d.minJump] ? 1 : 0;
        if (i - d.maxJump - 1 >= 0) active -= reachable[i - d.maxJump - 1] ? 1 : 0;
        reachable[i] = d.s[i] === "0" && active > 0;
    }
    return reachable.at(-1);
}

const implementation = jumpSeven;
export function solve(data: unknown): unknown { return implementation(data); }
