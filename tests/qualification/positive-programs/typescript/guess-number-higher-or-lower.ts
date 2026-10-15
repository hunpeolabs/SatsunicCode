// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ n, secret })=>{
        const trace = [];
        let low = 1, high = n;
        while(low <= high){
            const guess = low + Math.floor((high - low) / 2), reply = secret === guess ? 0 : secret < guess ? -1 : 1;
            trace.push({
                guess,
                reply
            });
            if (reply === 0) break;
            if (reply < 0) high = guess - 1;
            else low = guess + 1;
        }
        return trace;
    };
export function solve(data: unknown): unknown { return implementation(data); }
