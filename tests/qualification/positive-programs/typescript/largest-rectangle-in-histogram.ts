// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ heights })=>{
        const pending = [];
        let best = 0;
        for(let i = 0; i <= heights.length; i++){
            const height = heights[i] ?? 0;
            let start = i;
            while(pending.length && pending.at(-1).height > height){
                const previous = pending.pop();
                best = Math.max(best, previous.height * (i - previous.start));
                start = previous.start;
            }
            if (height > 0 && (!pending.length || pending.at(-1).height < height)) pending.push({
                height,
                start
            });
        }
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
