// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        let i = 0, j = text.length - 1;
        while(i < j){
            if (!/[a-z0-9]/i.test(text[i])) {
                i++;
                continue;
            }
            if (!/[a-z0-9]/i.test(text[j])) {
                j--;
                continue;
            }
            if (text[i++].toLowerCase() !== text[j--].toLowerCase()) return false;
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
