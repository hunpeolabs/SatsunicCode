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

function componentBoundary(g, land) {
    const seen = new Set(), out = [];
    for(let r = 0; r < g.length; r++)for(let c = 0; c < g[0].length; c++){
        const key = `${r},${c}`;
        if (g[r][c] !== land || seen.has(key)) continue;
        const cells = [
            [
                r,
                c
            ]
        ];
        seen.add(key);
        let boundary = false;
        for(let i = 0; i < cells.length; i++){
            const [x, y] = cells[i];
            if (x === 0 || y === 0 || x === g.length - 1 || y === g[0].length - 1) boundary = true;
            for (const [a, b] of neighbors(g, x, y))if (g[a][b] === land && !seen.has(`${a},${b}`)) {
                seen.add(`${a},${b}`);
                cells.push([
                    a,
                    b
                ]);
            }
        }
        out.push({
            cells,
            boundary
        });
    }
    return out;
}

const implementation = (d)=>componentBoundary(d.grid, 1).filter((c)=>!c.boundary).reduce((s, c)=>s + c.cells.length, 0);
export function solve(data: unknown): unknown { return implementation(data); }
