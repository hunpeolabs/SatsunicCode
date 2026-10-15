// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ matrix, target })=>{
        if (!matrix.length) return false;
        const width = matrix[0].length;
        let low = 0, high = matrix.length * width - 1;
        while(low <= high){
            const middle = Math.floor((low + high) / 2), value = matrix[Math.floor(middle / width)][middle % width];
            if (value === target) return true;
            if (value < target) low = middle + 1;
            else high = middle - 1;
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
