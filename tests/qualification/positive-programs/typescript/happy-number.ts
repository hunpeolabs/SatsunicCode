// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
function digitSquares(value) {
    let total = 0;
    while(value){
        const digit = value % 10;
        total += digit * digit;
        value = Math.floor(value / 10);
    }
    return total;
}

const implementation = ({ number })=>{
        let slow = number, fast = number;
        do {
            slow = digitSquares(slow);
            fast = digitSquares(digitSquares(fast));
        }while (fast !== 1 && slow !== fast)
        return fast === 1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
