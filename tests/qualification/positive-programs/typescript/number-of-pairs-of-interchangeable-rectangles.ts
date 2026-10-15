// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ rectangles })=>{
        const counts = new Map();
        let result = 0;
        for (const [w, h] of rectangles){
            let a = w, b = h;
            while(b){
                [a, b] = [
                    b,
                    a % b
                ];
            }
            const key = `${w / a}/${h / a}`, n = counts.get(key) ?? 0;
            result += n;
            counts.set(key, n + 1);
        }
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
