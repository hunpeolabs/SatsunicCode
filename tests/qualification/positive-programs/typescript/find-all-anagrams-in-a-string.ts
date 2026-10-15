// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, pattern })=>{
        const need = new Int32Array(26), out = [];
        for (const c of pattern){
            const i = c.charCodeAt(0) - 97;
            need[i] = need[i] + 1;
        }
        let missing = pattern.length;
        for(let right = 0; right < text.length; right++){
            const add = text.charCodeAt(right) - 97;
            if (need[add] > 0) missing--;
            need[add] = need[add] - 1;
            if (right >= pattern.length) {
                const remove = text.charCodeAt(right - pattern.length) - 97;
                need[remove] = need[remove] + 1;
                if (need[remove] > 0) missing++;
            }
            if (right >= pattern.length - 1 && missing === 0) out.push(right - pattern.length + 1);
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
