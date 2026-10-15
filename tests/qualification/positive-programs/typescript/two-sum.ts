// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a, target })=>{
        const first = new Map();
        let best = null;
        for(let j = 0; j < a.length; j++){
            const i = first.get(target - a[j]);
            if (i !== undefined && (!best || i < best[0] || i === best[0] && j < best[1])) best = [
                i,
                j
            ];
            if (!first.has(a[j])) first.set(a[j], j);
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
