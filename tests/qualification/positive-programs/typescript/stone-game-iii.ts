// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
const winner = (difference)=>difference > 0 ? "Alice" : difference < 0 ? "Bob" : "Tie";

const implementation = ({ values })=>{
        const diff = Array(values.length + 1).fill(0);
        for(let i = values.length - 1; i >= 0; i--){
            let best = -Infinity, sum = 0;
            for(let take = 1; take <= 3 && i + take <= values.length; take++){
                sum += values[i + take - 1];
                best = Math.max(best, sum - diff[i + take]);
            }
            diff[i] = best;
        }
        return winner(diff[0]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
