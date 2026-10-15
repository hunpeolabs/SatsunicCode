// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ rounds })=>{
        const active = [];
        let sum = 0;
        for (const token of rounds){
            if (token === "C") sum -= active.pop();
            else {
                const next = token === "D" ? active.at(-1) * 2 : token === "+" ? active.at(-1) + active.at(-2) : Number(token);
                active.push(next);
                sum += next;
            }
        }
        return sum;
    };
export function solve(data: unknown): unknown { return implementation(data); }
