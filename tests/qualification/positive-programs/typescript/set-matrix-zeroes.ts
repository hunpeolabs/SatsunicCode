// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ matrix })=>{
        const result = matrix.map((row)=>[
                ...row
            ]), rows = result.length, columns = result[0]?.length ?? 0;
        if (!rows || !columns) return result;
        const firstRow = result[0].some((v)=>v === 0), firstColumn = result.some((row)=>row[0] === 0);
        for(let r = 1; r < rows; r++)for(let c = 1; c < columns; c++)if (result[r][c] === 0) {
            result[r][0] = 0;
            result[0][c] = 0;
        }
        for(let r = 1; r < rows; r++)for(let c = 1; c < columns; c++)if (result[r][0] === 0 || result[0][c] === 0) result[r][c] = 0;
        if (firstRow) result[0].fill(0);
        if (firstColumn) for (const row of result)row[0] = 0;
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
