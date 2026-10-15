// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        let odd = -Infinity, even = 0;
        for (const value of values){
            const oldOdd = odd, oldEven = even;
            odd = Math.max(oldOdd, oldEven + value);
            even = Math.max(oldEven, oldOdd - value);
        }
        return Math.max(0, odd, even);
    };
export function solve(data: unknown): unknown { return implementation(data); }
