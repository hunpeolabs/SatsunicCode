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

const implementation = ({ grid })=>{
        const n = grid.length;
        if (grid[0][0] || grid[n - 1][n - 1]) return -1;
        const queue = [
            [
                0,
                1
            ]
        ], seen = new Set([
            0
        ]);
        for(let i = 0; i < queue.length; i++){
            const [at, distance] = queue[i];
            if (at === n * n - 1) return distance;
            for (const next of neighbors(at, n, n, true))if (!seen.has(next) && grid[Math.floor(next / n)][next % n] === 0) {
                seen.add(next);
                queue.push([
                    next,
                    distance + 1
                ]);
            }
        }
        return -1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
