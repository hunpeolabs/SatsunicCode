// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const counts = new Map();
        for (const value of values)counts.set(value, (counts.get(value) ?? 0) + 1);
        const path = [], result = [];
        function visit() {
            if (path.length === values.length) {
                result.push([
                    ...path
                ]);
                return;
            }
            for (const [value, count] of counts)if (count) {
                counts.set(value, count - 1);
                path.push(value);
                visit();
                path.pop();
                counts.set(value, count);
            }
        }
        visit();
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
