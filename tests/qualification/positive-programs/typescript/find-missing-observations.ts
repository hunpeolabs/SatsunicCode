// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ rolls, mean, missing })=>{
        if (!missing) return [];
        const total = mean * (rolls.length + missing) - rolls.reduce((a, b)=>a + b, 0);
        if (total < missing || total > 6 * missing) return [];
        const base = Math.floor(total / missing), extra = total % missing;
        return Array.from({
            length: missing
        }, (_, i)=>base + (i < extra ? 1 : 0));
    };
export function solve(data: unknown): unknown { return implementation(data); }
