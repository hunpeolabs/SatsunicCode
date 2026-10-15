// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, target })=>{
        let counts = new Map([
            [
                0,
                1n
            ]
        ]);
        for (const value of values){
            const next = new Map();
            for (const [sum, count] of counts){
                next.set(sum + value, (next.get(sum + value) ?? 0n) + count);
                next.set(sum - value, (next.get(sum - value) ?? 0n) + count);
            }
            counts = next;
        }
        return (counts.get(target) ?? 0n).toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
