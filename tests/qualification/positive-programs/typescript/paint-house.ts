// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ costs })=>{
        let prev = [
            0,
            0,
            0
        ];
        for (const row of costs)prev = row.map((cost, color)=>cost + Math.min(prev[(color + 1) % 3], prev[(color + 2) % 3]));
        return Math.min(...prev);
    };
export function solve(data: unknown): unknown { return implementation(data); }
