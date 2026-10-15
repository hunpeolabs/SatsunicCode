// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
const SYMBOLS = {
    I: 1,
    V: 5,
    X: 10,
    L: 50,
    C: 100,
    D: 500,
    M: 1000
};

const implementation = ({ roman })=>{
        let result = 0;
        for(let i = 0; i < roman.length; i++){
            const value = SYMBOLS[roman[i]];
            result += i + 1 < roman.length && value < SYMBOLS[roman[i + 1]] ? -value : value;
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
