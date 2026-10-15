// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ spells, potions, success })=>{
        const sorted = potions.slice().sort((a, b)=>a - b);
        return spells.map((spell)=>{
            let low = 0, high = sorted.length;
            while(low < high){
                const middle = Math.floor((low + high) / 2);
                if (spell * sorted[middle] >= success) high = middle;
                else low = middle + 1;
            }
            return sorted.length - low;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
