// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ products, searchWord })=>{
        const sorted = products.slice().sort(), out = [];
        for(let length = 1; length <= searchWord.length; length++){
            const prefix = searchWord.slice(0, length);
            let low = 0, high = sorted.length;
            while(low < high){
                const middle = Math.floor((low + high) / 2);
                if (sorted[middle] < prefix) low = middle + 1;
                else high = middle;
            }
            out.push(sorted.slice(low, low + 3).filter((name)=>name.startsWith(prefix)));
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
