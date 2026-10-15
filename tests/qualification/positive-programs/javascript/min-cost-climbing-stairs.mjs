// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ cost })=>{
        let two = 0, one = 0;
        for(let i = 2; i <= cost.length; i++)[two, one] = [
            one,
            Math.min(one + cost[i - 1], two + cost[i - 2])
        ];
        return one;
    };
export function solve(data) { return implementation(data); }
