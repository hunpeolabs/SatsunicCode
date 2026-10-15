// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ matrix })=>{
        const result = [];
        let top = 0, bottom = matrix.length - 1, left = 0, right = (matrix[0]?.length ?? 0) - 1;
        while(top <= bottom && left <= right){
            for(let c = left; c <= right; c++)result.push(matrix[top][c]);
            top++;
            for(let r = top; r <= bottom; r++)result.push(matrix[r][right]);
            right--;
            if (top <= bottom) {
                for(let c = right; c >= left; c--)result.push(matrix[bottom][c]);
                bottom--;
            }
            if (left <= right) {
                for(let r = bottom; r >= top; r--)result.push(matrix[r][left]);
                left++;
            }
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
