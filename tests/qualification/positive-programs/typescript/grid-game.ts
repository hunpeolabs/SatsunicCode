// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ grid })=>{
        let top = grid[0].reduce((s, v)=>s + v, 0), bottom = 0, result = Infinity;
        for(let i = 0; i < grid[0].length; i++){
            top -= grid[0][i];
            result = Math.min(result, Math.max(top, bottom));
            bottom += grid[1][i];
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
