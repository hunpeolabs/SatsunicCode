// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
const sorted = (a)=>[
        ...a
    ].sort((x, y)=>x - y);

const implementation = ({ values })=>{
        const ordered = sorted(values), path = [], result = [];
        function visit(i) {
            if (i === ordered.length) {
                result.push([
                    ...path
                ]);
                return;
            }
            visit(i + 1);
            path.push(ordered[i]);
            visit(i + 1);
            path.pop();
        }
        visit(0);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
