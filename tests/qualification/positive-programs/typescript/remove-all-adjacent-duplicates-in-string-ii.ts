// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, k })=>{
        const runs = [];
        for (const c of text){
            if (runs.at(-1)?.letter === c) runs.at(-1).count++;
            else runs.push({
                letter: c,
                count: 1
            });
            if (runs.at(-1).count === k) runs.pop();
        }
        return runs.map((run)=>run.letter.repeat(run.count)).join("");
    };
export function solve(data: unknown): unknown { return implementation(data); }
