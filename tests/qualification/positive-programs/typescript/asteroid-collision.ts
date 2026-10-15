// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ bodies })=>{
        const survivors = [];
        for (const body of bodies){
            let alive = true;
            while(alive && body < 0 && (survivors.at(-1) ?? 0) > 0){
                const other = survivors.at(-1);
                if (other < -body) survivors.pop();
                else if (other === -body) {
                    survivors.pop();
                    alive = false;
                } else alive = false;
            }
            if (alive) survivors.push(body);
        }
        return survivors;
    };
export function solve(data: unknown): unknown { return implementation(data); }
