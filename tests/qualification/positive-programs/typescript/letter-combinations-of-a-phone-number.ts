// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
const letters = {
    2: "abc",
    3: "def",
    4: "ghi",
    5: "jkl",
    6: "mno",
    7: "pqrs",
    8: "tuv",
    9: "wxyz"
};

const implementation = ({ digits })=>{
        if (!digits) return [];
        const result = [];
        function visit(index, prefix) {
            if (index === digits.length) {
                result.push(prefix);
                return;
            }
            for (const c of letters[digits[index]])visit(index + 1, prefix + c);
        }
        visit(0, "");
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
