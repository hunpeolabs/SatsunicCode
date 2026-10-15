// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const entries = [];
        return operations.map((operation)=>{
            if (operation.op === "push") {
                entries.push({
                    value: operation.value,
                    minimum: Math.min(operation.value, entries.at(-1)?.minimum ?? Infinity)
                });
                return null;
            }
            if (operation.op === "pop") return entries.pop()?.value ?? null;
            return operation.op === "top" ? entries.at(-1)?.value ?? null : entries.at(-1)?.minimum ?? null;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
