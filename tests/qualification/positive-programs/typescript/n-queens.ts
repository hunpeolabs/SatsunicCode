// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
const queenBoard = (columns)=>columns.map((column)=>".".repeat(column) + "Q" + ".".repeat(columns.length - column - 1));

const implementation = ({ n })=>{
        const columns = [], used = new Set(), up = new Set(), down = new Set(), result = [];
        function visit(row) {
            if (row === n) {
                result.push(queenBoard(columns));
                return;
            }
            for(let c = 0; c < n; c++)if (!used.has(c) && !up.has(row + c) && !down.has(row - c)) {
                columns.push(c);
                used.add(c);
                up.add(row + c);
                down.add(row - c);
                visit(row + 1);
                columns.pop();
                used.delete(c);
                up.delete(row + c);
                down.delete(row - c);
            }
        }
        visit(0);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
