// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
function indexedPermutations(values) {
    const used = Array(values.length).fill(false), path = [], result = [];
    function visit() {
        if (path.length === values.length) {
            result.push([
                ...path
            ]);
            return;
        }
        for(let i = 0; i < values.length; i++)if (!used[i]) {
            used[i] = true;
            path.push(values[i]);
            visit();
            path.pop();
            used[i] = false;
        }
    }
    visit();
    return result;
}

const implementation = ({ values })=>indexedPermutations(values);
export function solve(data: unknown): unknown { return implementation(data); }
