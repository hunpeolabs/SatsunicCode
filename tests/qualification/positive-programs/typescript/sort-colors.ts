// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ colors })=>{
        const a = colors.slice();
        let low = 0, at = 0, high = a.length - 1;
        while(at <= high){
            if (a[at] === 0) {
                [a[low], a[at]] = [
                    a[at],
                    a[low]
                ];
                low++;
                at++;
            } else if (a[at] === 2) {
                [a[high], a[at]] = [
                    a[at],
                    a[high]
                ];
                high--;
            } else at++;
        }
        return a;
    };
export function solve(data: unknown): unknown { return implementation(data); }
