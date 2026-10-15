// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, target })=>{
        const a = values.slice().sort((a, b)=>a - b), powers = [
            1
        ], mod = 1_000_000_007;
        for(let i = 1; i <= a.length; i++)powers.push(powers[i - 1] * 2 % mod);
        let i = 0, j = a.length - 1, total = 0;
        while(i <= j)if (a[i] + a[j] <= target) {
            total = (total + powers[j - i]) % mod;
            i++;
        } else j--;
        return total;
    };
export function solve(data: unknown): unknown { return implementation(data); }
