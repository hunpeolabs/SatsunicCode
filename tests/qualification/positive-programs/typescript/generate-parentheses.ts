// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ pairs })=>{
        const result = [];
        function visit(prefix, open, close) {
            if (prefix.length === pairs * 2) {
                result.push(prefix);
                return;
            }
            if (open < pairs) visit(prefix + "(", open + 1, close);
            if (close < open) visit(prefix + ")", open, close + 1);
        }
        visit("", 0, 0);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
