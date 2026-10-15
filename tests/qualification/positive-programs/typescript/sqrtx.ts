// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ value })=>{
        let low = 0, high = 1_000_000, answer = 0;
        while(low <= high){
            const middle = Math.floor((low + high) / 2);
            if (middle * middle <= value) {
                answer = middle;
                low = middle + 1;
            } else high = middle - 1;
        }
        return answer;
    };
export function solve(data: unknown): unknown { return implementation(data); }
