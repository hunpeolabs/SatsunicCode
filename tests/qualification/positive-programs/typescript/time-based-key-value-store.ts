// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const store = new Map(), out = [];
        for (const op of operations){
            if (op.type === "set") {
                const entries = store.get(op.key) ?? [];
                entries.push({
                    timestamp: op.timestamp,
                    value: op.value
                });
                store.set(op.key, entries);
                out.push(null);
            } else {
                const entries = store.get(op.key) ?? [];
                let low = 0, high = entries.length;
                while(low < high){
                    const middle = Math.floor((low + high) / 2);
                    if (entries[middle].timestamp <= op.timestamp) low = middle + 1;
                    else high = middle;
                }
                out.push(low ? entries[low - 1].value : "");
            }
        }
        return out;
    };
export function solve(data: unknown): unknown { return implementation(data); }
