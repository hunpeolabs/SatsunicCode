// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ number })=>{
        if (number < 0 || number !== 0 && number % 10 === 0) return false;
        let remaining = number, reversed = 0;
        while(remaining > reversed){
            reversed = reversed * 10 + remaining % 10;
            remaining = Math.floor(remaining / 10);
        }
        return remaining === reversed || remaining === Math.floor(reversed / 10);
    };
export function solve(data: unknown): unknown { return implementation(data); }
