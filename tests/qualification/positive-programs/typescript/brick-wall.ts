// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ wall })=>{
        const count = new Map();
        let best = 0;
        for (const row of wall){
            let x = 0;
            for(let i = 0; i < row.length - 1; i++){
                x += row[i];
                const n = (count.get(x) ?? 0) + 1;
                count.set(x, n);
                best = Math.max(best, n);
            }
        }
        return wall.length - best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
