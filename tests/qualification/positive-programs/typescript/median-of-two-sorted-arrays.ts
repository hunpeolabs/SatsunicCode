// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b })=>{
        const x = a.length <= b.length ? a : b, y = a.length <= b.length ? b : a, leftCount = Math.floor((x.length + y.length + 1) / 2);
        let low = 0, high = x.length;
        while(low <= high){
            const i = Math.floor((low + high) / 2), j = leftCount - i, xl = i ? x[i - 1] : -Infinity, xr = i < x.length ? x[i] : Infinity, yl = j ? y[j - 1] : -Infinity, yr = j < y.length ? y[j] : Infinity;
            if (xl <= yr && yl <= xr) return (x.length + y.length) % 2 ? Math.max(xl, yl) : (Math.max(xl, yl) + Math.min(xr, yr)) / 2;
            if (xl > yr) high = i - 1;
            else low = i + 1;
        }
        throw Error("IMPOSSIBLE_VALID_INPUT");
    };
export function solve(data: unknown): unknown { return implementation(data); }
