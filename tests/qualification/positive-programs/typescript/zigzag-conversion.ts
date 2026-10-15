// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, rows })=>{
        if (rows === 1 || rows >= text.length) return text;
        const buckets = Array(rows).fill("");
        let row = 0, direction = 1;
        for (const c of text){
            buckets[row] = buckets[row] + c;
            if (row === 0) direction = 1;
            else if (row === rows - 1) direction = -1;
            row += direction;
        }
        return buckets.join("");
    };
export function solve(data: unknown): unknown { return implementation(data); }
