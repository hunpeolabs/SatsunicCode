// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ board, word })=>{
        const rows = board.length, columns = board[0]?.length ?? 0, used = Array.from({
            length: rows
        }, ()=>Array(columns).fill(false));
        function visit(r, c, i) {
            if (r < 0 || c < 0 || r >= rows || c >= columns || used[r][c] || board[r][c] !== word[i]) return false;
            if (i === word.length - 1) return true;
            used[r][c] = true;
            const found = visit(r + 1, c, i + 1) || visit(r - 1, c, i + 1) || visit(r, c + 1, i + 1) || visit(r, c - 1, i + 1);
            used[r][c] = false;
            return found;
        }
        for(let r = 0; r < rows; r++)for(let c = 0; c < columns; c++)if (visit(r, c, 0)) return true;
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
