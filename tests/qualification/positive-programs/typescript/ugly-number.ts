// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ number })=>{
        if (number <= 0) return false;
        let value = number;
        for (const divisor of [
            2,
            3,
            5
        ])while(value % divisor === 0)value /= divisor;
        return value === 1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
