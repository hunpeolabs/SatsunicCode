// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, words })=>{
        const reachable = Array(text.length + 1).fill(false);
        reachable[0] = true;
        for(let end = 1; end <= text.length; end++)for (const w of words)if (w.length <= end && reachable[end - w.length] && text.slice(end - w.length, end) === w) {
            reachable[end] = true;
            break;
        }
        return reachable[text.length];
    };
export function solve(data: unknown): unknown { return implementation(data); }
