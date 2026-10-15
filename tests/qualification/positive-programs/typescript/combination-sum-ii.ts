// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
const sorted = (a)=>[
        ...a
    ].sort((x, y)=>x - y);

const implementation = ({ values, target })=>{
        const ordered = sorted(values), result = [], path = [];
        function visit(start, remaining) {
            if (!remaining) {
                result.push([
                    ...path
                ]);
                return;
            }
            for(let i = start; i < ordered.length && ordered[i] <= remaining; i++){
                if (i > start && ordered[i] === ordered[i - 1]) continue;
                path.push(ordered[i]);
                visit(i + 1, remaining - ordered[i]);
                path.pop();
            }
        }
        visit(0, target);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
