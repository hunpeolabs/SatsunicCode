// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b })=>{
        if (a.length !== b.length) return false;
        const ab = new Map(), ba = new Map();
        for(let i = 0; i < a.length; i++){
            const x = a[i], y = b[i];
            if (ab.has(x) && ab.get(x) !== y || ba.has(y) && ba.get(y) !== x) return false;
            ab.set(x, y);
            ba.set(y, x);
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
