// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.


const implementation = ({ homepage, operations })=>{
        let current = {
            url: homepage,
            previous: null,
            next: null
        };
        return operations.map((operation)=>{
            if (operation.op === "visit") {
                const next = {
                    url: operation.url,
                    previous: current,
                    next: null
                };
                current.next = next;
                current = next;
                return null;
            }
            for(let i = 0; i < operation.steps; i++){
                const next = operation.op === "back" ? current.previous : current.next;
                if (!next) break;
                current = next;
            }
            return current.url;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
