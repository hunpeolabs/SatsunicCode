// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        const a = values.slice().sort((a, b)=>a - b), out = [];
        for(let i = 0; i < a.length - 2; i++){
            if (i && a[i] === a[i - 1]) continue;
            let left = i + 1, right = a.length - 1;
            while(left < right){
                const sum = a[i] + a[left] + a[right];
                if (sum === 0) {
                    out.push([
                        a[i],
                        a[left],
                        a[right]
                    ]);
                    const lo = a[left], hi = a[right];
                    while(left < right && a[left] === lo)left++;
                    while(left < right && a[right] === hi)right--;
                } else if (sum < 0) left++;
                else right--;
            }
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
