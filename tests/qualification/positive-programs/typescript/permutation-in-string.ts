// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, pattern })=>{
        if (!pattern) return true;
        if (pattern.length > text.length) return false;
        const counts = new Int32Array(26);
        for (const c of pattern)counts[c.charCodeAt(0) - 97] = counts[c.charCodeAt(0) - 97] + 1;
        for(let i = 0; i < text.length; i++){
            const add = text.charCodeAt(i) - 97;
            counts[add] = counts[add] - 1;
            if (i >= pattern.length) {
                const remove = text.charCodeAt(i - pattern.length) - 97;
                counts[remove] = counts[remove] + 1;
            }
            if (i >= pattern.length - 1 && counts.every((c)=>c === 0)) return true;
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
