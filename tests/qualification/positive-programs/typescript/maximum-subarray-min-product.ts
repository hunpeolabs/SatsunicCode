// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
const modulo = (value)=>Number(value % 1_000_000_007n);

const bmax = (a, b)=>a > b ? a : b;

const implementation = ({ values })=>{
        const prefix = [
            0n
        ];
        for (const v of values)prefix.push(prefix[prefix.length - 1] + BigInt(v));
        const stack = [];
        let best = 0n;
        for(let right = 0; right <= values.length; right++){
            while(stack.length && (right === values.length || values[stack[stack.length - 1]] >= values[right])){
                const at = stack.pop(), left = stack[stack.length - 1] ?? -1, product = BigInt(values[at]) * (prefix[right] - prefix[left + 1]);
                best = bmax(best, product);
            }
            if (right < values.length) stack.push(right);
        }
        return modulo(best);
    };
export function solve(data: unknown): unknown { return implementation(data); }
