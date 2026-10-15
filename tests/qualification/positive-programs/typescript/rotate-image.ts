// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ matrix })=>{
        const result = matrix.map((row)=>[
                ...row
            ]);
        for(let r = 0; r < result.length; r++)for(let c = r + 1; c < result.length; c++)[result[r][c], result[c][r]] = [
            result[c][r],
            result[r][c]
        ];
        for (const row of result)row.reverse();
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
