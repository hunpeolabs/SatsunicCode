// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>{
        function sort(a) {
            if (a.length < 2) return [
                ...a
            ];
            const mid = Math.floor(a.length / 2), left = sort(a.slice(0, mid)), right = sort(a.slice(mid)), out = [];
            let i = 0, j = 0;
            while(i < left.length || j < right.length){
                if (j === right.length || i < left.length && left[i] <= right[j]) out.push(left[i++]);
                else out.push(right[j++]);
            }
            return out;
        }
        return sort(a);
    };
export function solve(data: unknown): unknown { return implementation(data); }
