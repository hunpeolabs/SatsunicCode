// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ grid })=>{
        let total = 0;
        for(let r = 0; r < grid.length; r++)for(let c = 0; c < grid[r].length; c++)if (grid[r][c] === 1) {
            total += 4;
            if (r && grid[r - 1][c] === 1) total -= 2;
            if (c && grid[r][c - 1] === 1) total -= 2;
        }
        return total;
    };
export function solve(data: unknown): unknown { return implementation(data); }
