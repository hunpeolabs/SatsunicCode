// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.
const ordered = (group)=>group.map((a)=>a.sort()).sort((a, b)=>{
        for(let i = 0; i < Math.min(a.length, b.length); i++)if (a[i] !== b[i]) return a[i] < b[i] ? -1 : 1;
        return a.length - b.length;
    });

const implementation = ({ words: a })=>{
        const m = new Map();
        for (const s of a){
            const c = Array(26).fill(0);
            for (const x of s){
                const i = x.charCodeAt(0) - 97;
                c[i] = c[i] + 1;
            }
            const key = c.join(",");
            m.set(key, [
                ...m.get(key) ?? [],
                s
            ]);
        }
        return ordered([
            ...m.values()
        ]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
