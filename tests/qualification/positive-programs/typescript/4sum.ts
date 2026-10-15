// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, target })=>{
        const a = values.slice().sort((a, b)=>a - b), out = [];
        for(let i = 0; i < a.length - 3; i++){
            if (i && a[i] === a[i - 1]) continue;
            for(let j = i + 1; j < a.length - 2; j++){
                if (j > i + 1 && a[j] === a[j - 1]) continue;
                let left = j + 1, right = a.length - 1;
                while(left < right){
                    const sum = a[i] + a[j] + a[left] + a[right];
                    if (sum === target) {
                        out.push([
                            a[i],
                            a[j],
                            a[left],
                            a[right]
                        ]);
                        const lo = a[left], hi = a[right];
                        while(left < right && a[left] === lo)left++;
                        while(left < right && a[right] === hi)right--;
                    } else if (sum < target) left++;
                    else right--;
                }
            }
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
