// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.
const directions = [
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

const eight = directions.concat([
    [
        1,
        1
    ],
    [
        1,
        -1
    ],
    [
        -1,
        1
    ],
    [
        -1,
        -1
    ]
]);

function neighbors(at, rows, cols, diagonal = false) {
    const r = Math.floor(at / cols), c = at % cols, out = [];
    for (const [dr, dc] of diagonal ? eight : directions){
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols) out.push(nr * cols + nc);
    }
    return out;
}

const implementation = ({ board })=>{
        if (!board.length) return [];
        const R = board.length, C = board[0].length, safe = new Set(), queue = [];
        for(let r = 0; r < R; r++)for(let c = 0; c < C; c++)if ((r === 0 || c === 0 || r === R - 1 || c === C - 1) && board[r][c] === "O") {
            safe.add(r * C + c);
            queue.push(r * C + c);
        }
        for(let i = 0; i < queue.length; i++)for (const next of neighbors(queue[i], R, C))if (!safe.has(next) && board[Math.floor(next / C)][next % C] === "O") {
            safe.add(next);
            queue.push(next);
        }
        return board.map((row, r)=>[
                ...row
            ].map((v, c)=>v === "O" && !safe.has(r * C + c) ? "X" : v).join(""));
    };
export function solve(data: unknown): unknown { return implementation(data); }
