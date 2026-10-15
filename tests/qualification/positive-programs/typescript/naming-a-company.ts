// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ ideas })=>{
        const groups = Array.from({
            length: 26
        }, ()=>new Set());
        for (const s of ideas)groups[s.charCodeAt(0) - 97].add(s.slice(1));
        let count = 0;
        for(let i = 0; i < 26; i++)for(let j = i + 1; j < 26; j++){
            let common = 0;
            for (const s of groups[i])if (groups[j].has(s)) common++;
            count += 2 * (groups[i].size - common) * (groups[j].size - common);
        }
        return count;
    };
export function solve(data: unknown): unknown { return implementation(data); }
