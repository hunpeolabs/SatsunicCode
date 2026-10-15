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

function components(grid) {
    if (!grid.length) return [];
    const rows = grid.length, cols = grid[0].length, seen = new Set(), out = [];
    for(let at = 0; at < rows * cols; at++)if (grid[Math.floor(at / cols)][at % cols] === 1 && !seen.has(at)) {
        const group = [
            at
        ];
        seen.add(at);
        for(let i = 0; i < group.length; i++)for (const next of neighbors(group[i], rows, cols))if (grid[Math.floor(next / cols)][next % cols] === 1 && !seen.has(next)) {
            seen.add(next);
            group.push(next);
        }
        out.push(group);
    }
    return out;
}

const implementation = ({ grid })=>{
        const n = grid.length, first = components(grid)[0], firstSet = new Set(first), seen = new Set(first), queue = first.map((at)=>[
                at,
                0
            ]);
        for(let i = 0; i < queue.length; i++){
            const [at, distance] = queue[i];
            for (const next of neighbors(at, n, n))if (!seen.has(next)) {
                if (grid[Math.floor(next / n)][next % n] === 1 && !firstSet.has(next)) return distance;
                seen.add(next);
                queue.push([
                    next,
                    distance + 1
                ]);
            }
        }
        throw Error("IMPOSSIBLE_TWO_ISLANDS");
    };
export function solve(data: unknown): unknown { return implementation(data); }
