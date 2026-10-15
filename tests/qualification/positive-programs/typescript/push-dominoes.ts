// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ dominoes })=>{
        const a = ("L" + dominoes + "R").split("");
        let left = 0;
        for(let right = 1; right < a.length; right++){
            if (a[right] === ".") continue;
            if (a[left] === a[right]) for(let i = left + 1; i < right; i++)a[i] = a[left];
            else if (a[left] === "R" && a[right] === "L") for(let i = left + 1, j = right - 1; i < j; i++, j--){
                a[i] = "R";
                a[j] = "L";
            }
            left = right;
        }
        return a.slice(1, -1).join("");
    };
export function solve(data: unknown): unknown { return implementation(data); }
