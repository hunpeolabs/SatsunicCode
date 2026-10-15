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

const INF = 2147483647;

const implementation = ({ rooms })=>{
        if (!rooms.length) return [];
        const R = rooms.length, C = rooms[0].length, copy = rooms.map((row)=>row.slice()), queue = [];
        for(let r = 0; r < R; r++)for(let c = 0; c < C; c++)if (copy[r][c] === 0) queue.push(r * C + c);
        for(let i = 0; i < queue.length; i++){
            const at = queue[i], distance = copy[Math.floor(at / C)][at % C];
            for (const next of neighbors(at, R, C)){
                const r = Math.floor(next / C), c = next % C;
                if (copy[r][c] === INF) {
                    copy[r][c] = distance + 1;
                    queue.push(next);
                }
            }
        }
        return copy;
    };
export function solve(data: unknown): unknown { return implementation(data); }
