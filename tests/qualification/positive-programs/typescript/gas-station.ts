// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: greedy-bit; no author/oracle/bank imports at learner runtime.
function gasStart(d) {
    let total = 0, tank = 0, start = 0;
    for(let i = 0; i < d.gas.length; i++){
        const change = d.gas[i] - d.cost[i];
        total += change;
        tank += change;
        if (tank < 0) {
            start = i + 1;
            tank = 0;
        }
    }
    return total < 0 ? -1 : start % d.gas.length;
}

const implementation = gasStart;
export function solve(data: unknown): unknown { return implementation(data); }
