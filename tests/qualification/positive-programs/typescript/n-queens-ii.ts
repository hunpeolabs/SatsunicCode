// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
function queenCount(n) {
    const all = (1 << n) - 1;
    function visit(columns, left, right) {
        if (columns === all) return 1;
        let choices = all & ~(columns | left | right), count = 0;
        while(choices){
            const bit = choices & -choices;
            choices -= bit;
            count += visit(columns | bit, (left | bit) << 1, (right | bit) >>> 1);
        }
        return count;
    }
    return visit(0, 0, 0);
}

const implementation = ({ n })=>queenCount(n);
export function solve(data: unknown): unknown { return implementation(data); }
