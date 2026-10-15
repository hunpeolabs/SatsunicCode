// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
const dirs = [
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

function neighbors(g, r, c) {
    return dirs.map(([dr, dc])=>[
            r + dr,
            c + dc
        ]).filter(([x, y])=>x >= 0 && x < g.length && y >= 0 && y < g[0].length);
}

function farLand(g) {
    const h = g.length, w = g[0].length, dist = Array.from({
        length: h
    }, ()=>Array(w).fill(-1)), q = [];
    for(let r = 0; r < h; r++)for(let c = 0; c < w; c++)if (g[r][c] === 1) {
        dist[r][c] = 0;
        q.push([
            r,
            c
        ]);
    }
    if (!q.length || q.length === h * w) return -1;
    let answer = 0;
    for(let i = 0; i < q.length; i++){
        const [r, c] = q[i];
        for (const [x, y] of neighbors(g, r, c))if (dist[x][y] === -1) {
            dist[x][y] = dist[r][c] + 1;
            answer = dist[x][y];
            q.push([
                x,
                y
            ]);
        }
    }
    return answer;
}

const implementation = (d)=>farLand(d.grid);
export function solve(data: unknown): unknown { return implementation(data); }
