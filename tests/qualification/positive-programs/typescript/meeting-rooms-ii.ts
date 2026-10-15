// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ intervals })=>{
        const events = intervals.flatMap(([start, end])=>[
                [
                    start,
                    1
                ],
                [
                    end,
                    -1
                ]
            ]).sort((a, b)=>a[0] - b[0] || a[1] - b[1]);
        let active = 0, best = 0;
        for (const [, change] of events){
            active += change;
            best = Math.max(best, active);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
