// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
const bmax = (a, b)=>a > b ? a : b;

const bmin = (a, b)=>a < b ? a : b;

const implementation = ({ values })=>{
        let high = BigInt(values[0]), low = high, best = high;
        for(let i = 1; i < values.length; i++){
            const x = BigInt(values[i]), a = high * x, b = low * x;
            high = bmax(x, bmax(a, b));
            low = bmin(x, bmin(a, b));
            best = bmax(best, high);
        }
        return best.toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
