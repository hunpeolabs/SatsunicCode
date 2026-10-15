// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ grid, shift })=>{
        const rows = grid.length, columns = grid[0]?.length ?? 0, result = grid.map((row)=>[
                ...row
            ]);
        if (!rows || !columns) return result;
        const total = rows * columns;
        for(let r = 0; r < rows; r++)for(let c = 0; c < columns; c++){
            const destination = (r * columns + c + shift % total) % total;
            result[Math.floor(destination / columns)][destination % columns] = grid[r][c];
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
