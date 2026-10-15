// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, target })=>{
        let i = 0, j = a.length - 1;
        while(i < j){
            const sum = a[i] + a[j];
            if (sum === target) {
                while(j - 1 > i && a[j - 1] === a[j])j--;
                return [
                    i,
                    j
                ];
            }
            if (sum < target) i++;
            else j--;
        }
        return null;
    };
export function solve(data: unknown): unknown { return implementation(data); }
