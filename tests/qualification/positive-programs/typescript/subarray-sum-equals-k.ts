// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, k })=>{
        const c = new Map([
            [
                0,
                1
            ]
        ]);
        let sum = 0, result = 0;
        for (const v of a){
            sum += v;
            result += c.get(sum - k) ?? 0;
            c.set(sum, (c.get(sum) ?? 0) + 1);
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
