// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ n, k })=>{
        const result = [], path = [];
        function visit(start) {
            if (path.length === k) {
                result.push([
                    ...path
                ]);
                return;
            }
            for(let value = start; value <= n - (k - path.length) + 1; value++){
                path.push(value);
                visit(value + 1);
                path.pop();
            }
        }
        visit(1);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
