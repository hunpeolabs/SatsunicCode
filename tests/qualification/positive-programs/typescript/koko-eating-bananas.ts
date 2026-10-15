// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ piles, hours })=>{
        let low = 1, high = Math.max(...piles);
        while(low < high){
            const speed = Math.floor((low + high) / 2), needed = piles.reduce((s, pile)=>s + Math.ceil(pile / speed), 0);
            if (needed <= hours) high = speed;
            else low = speed + 1;
        }
        return low;
    };
export function solve(data: unknown): unknown { return implementation(data); }
