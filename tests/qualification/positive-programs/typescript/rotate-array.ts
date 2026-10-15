// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, k })=>{
        const a = values.slice();
        if (!a.length) return a;
        const count = k % a.length, reverse = (i, j)=>{
            while(i < j){
                [a[i], a[j]] = [
                    a[j],
                    a[i]
                ];
                i++;
                j--;
            }
        };
        reverse(0, a.length - 1);
        reverse(0, count - 1);
        reverse(count, a.length - 1);
        return a;
    };
export function solve(data: unknown): unknown { return implementation(data); }
