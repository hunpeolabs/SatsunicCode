// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ digits })=>{
        let two = 1n, one = digits[0] === "0" ? 0n : 1n;
        for(let i = 1; i < digits.length; i++){
            let next = digits[i] === "0" ? 0n : one;
            const pair = Number(digits.slice(i - 1, i + 1));
            if (pair >= 10 && pair <= 26) next += two;
            [two, one] = [
                one,
                next
            ];
        }
        return one.toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
