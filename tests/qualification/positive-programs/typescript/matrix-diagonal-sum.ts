// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ matrix })=>{
        let result = 0;
        for(let r = 0; r < matrix.length; r++){
            result += matrix[r][r];
            if (r !== matrix.length - 1 - r) result += matrix[r][matrix.length - 1 - r];
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
