// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, pairs })=>{
        if (!pairs) return 0;
        const a = values.slice().sort((a, b)=>a - b);
        let low = 0, high = a[a.length - 1] - a[0];
        while(low < high){
            const difference = Math.floor((low + high) / 2);
            let formed = 0;
            for(let i = 0; i + 1 < a.length;)if (a[i + 1] - a[i] <= difference) {
                formed++;
                i += 2;
            } else i++;
            if (formed >= pairs) high = difference;
            else low = difference + 1;
        }
        return low;
    };
export function solve(data: unknown): unknown { return implementation(data); }
