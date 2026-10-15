// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, k })=>{
        const first = new Map([
            [
                0,
                -1
            ]
        ]);
        let sum = 0;
        for(let i = 0; i < values.length; i++){
            sum += values[i];
            const mod = k ? (sum % Math.abs(k) + Math.abs(k)) % Math.abs(k) : sum;
            const j = first.get(mod);
            if (j !== undefined) {
                if (i - j >= 2) return true;
            } else first.set(mod, i);
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
