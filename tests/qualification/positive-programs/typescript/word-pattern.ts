// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ pattern, words })=>{
        if (pattern.length !== words.length) return false;
        const forward = new Map(), back = new Map();
        for(let i = 0; i < pattern.length; i++){
            const c = pattern[i], w = words[i];
            if (forward.has(c) && forward.get(c) !== w || back.has(w) && back.get(w) !== c) return false;
            forward.set(c, w);
            back.set(w, c);
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
