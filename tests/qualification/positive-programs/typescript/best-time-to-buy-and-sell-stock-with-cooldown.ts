// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ prices })=>{
        let hold = -Infinity, sold = -Infinity, rest = 0;
        for (const price of prices){
            const oldHold = hold, oldSold = sold, oldRest = rest;
            hold = Math.max(oldHold, oldRest - price);
            sold = oldHold + price;
            rest = Math.max(oldRest, oldSold);
        }
        return Math.max(rest, sold);
    };
export function solve(data: unknown): unknown { return implementation(data); }
