// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        const n = text.length, pal = Array.from({
            length: n
        }, ()=>Array(n).fill(false));
        for(let start = n - 1; start >= 0; start--)for(let end = start; end < n; end++)pal[start][end] = text[start] === text[end] && (end - start < 2 || pal[start + 1][end - 1]);
        const result = [], path = [];
        function visit(start) {
            if (start === n) {
                result.push([
                    ...path
                ]);
                return;
            }
            for(let end = start; end < n; end++)if (pal[start][end]) {
                path.push(text.slice(start, end + 1));
                visit(end + 1);
                path.pop();
            }
        }
        visit(0);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
