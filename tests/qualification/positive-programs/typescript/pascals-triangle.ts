// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ rows })=>{
        const out = [];
        for(let i = 0; i < rows; i++){
            const row = Array(i + 1).fill(1);
            for(let j = 1; j < i; j++)row[j] = out[i - 1][j - 1] + out[i - 1][j];
            out.push(row);
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
