// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, queries })=>{
        const sums = [
            0
        ];
        for (const v of a)sums.push(sums.at(-1) + v);
        return queries.map(([i, j])=>sums[j + 1] - sums[i]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
