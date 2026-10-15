// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
const neighbors = [
    [
        1,
        0
    ],
    [
        -1,
        0
    ],
    [
        0,
        1
    ],
    [
        0,
        -1
    ]
];

const implementation = ({ matrix })=>{
        const rows = matrix.length, columns = matrix[0]?.length ?? 0, memo = Array.from({
            length: rows
        }, ()=>Array(columns).fill(0));
        function visit(r, c) {
            if (memo[r][c]) return memo[r][c];
            let best = 1;
            for (const [dr, dc] of neighbors){
                const nr = r + dr, nc = c + dc;
                if (nr >= 0 && nc >= 0 && nr < rows && nc < columns && matrix[nr][nc] > matrix[r][c]) best = Math.max(best, 1 + visit(nr, nc));
            }
            memo[r][c] = best;
            return best;
        }
        let best = 0;
        for(let r = 0; r < rows; r++)for(let c = 0; c < columns; c++)best = Math.max(best, visit(r, c));
        return best;
    };
export function solve(data: unknown): unknown { return implementation(data); }
