// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const a = [], positions = new Map();
        return operations.map((o)=>{
            if (o.op === "random") return a.length ? a[Math.floor(o.draw * a.length)] : null;
            const index = positions.get(o.value);
            if (o.op === "insert") {
                if (index !== undefined) return false;
                positions.set(o.value, a.length);
                a.push(o.value);
                return true;
            }
            if (index === undefined) return false;
            const tail = a[a.length - 1];
            a[index] = tail;
            positions.set(tail, index);
            a.pop();
            positions.delete(o.value);
            return true;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
