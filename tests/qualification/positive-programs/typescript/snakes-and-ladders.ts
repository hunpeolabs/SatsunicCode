// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.
function squareValue(board, square) {
    const n = board.length, rowFromBottom = Math.floor((square - 1) / n), col = (square - 1) % n;
    return board[n - 1 - rowFromBottom][rowFromBottom % 2 ? n - 1 - col : col];
}

const implementation = ({ board })=>{
        const end = board.length ** 2, queue = [
            [
                1,
                0
            ]
        ], seen = new Set([
            1
        ]);
        for(let i = 0; i < queue.length; i++){
            const [at, distance] = queue[i];
            if (at === end) return distance;
            for(let roll = 1; roll <= 6 && at + roll <= end; roll++){
                const jump = squareValue(board, at + roll), next = jump === -1 ? at + roll : jump;
                if (!seen.has(next)) {
                    seen.add(next);
                    queue.push([
                        next,
                        distance + 1
                    ]);
                }
            }
        }
        return -1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
