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

function oceanReach(g, pacific, strict = false) {
    if (!g.length) return new Set();
    const R = g.length, C = g[0].length, seen = new Set(), queue = [];
    for(let r = 0; r < R; r++)for(let c = 0; c < C; c++)if (pacific ? r === 0 || c === 0 : r === R - 1 || c === C - 1) {
        const at = r * C + c;
        seen.add(at);
        queue.push(at);
    }
    for(let i = 0; i < queue.length; i++){
        const at = queue[i], height = g[Math.floor(at / C)][at % C];
        for (const next of neighbors(at, R, C))if (!seen.has(next) && (strict ? g[Math.floor(next / C)][next % C] > height : g[Math.floor(next / C)][next % C] >= height)) {
            seen.add(next);
            queue.push(next);
        }
    }
    return seen;
}

const implementation = ({ heights })=>{
        const a = oceanReach(heights, true), b = oceanReach(heights, false), C = heights[0]?.length ?? 0;
        return [
            ...a
        ].filter((at)=>b.has(at)).sort((a, b)=>a - b).map((at)=>[
                Math.floor(at / C),
                at % C
            ]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
