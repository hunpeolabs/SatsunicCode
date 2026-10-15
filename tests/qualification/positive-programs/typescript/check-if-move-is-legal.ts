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

const implementation = ({ board, row, column, color })=>{
        const opponent = color === "B" ? "W" : "B";
        for (const [dr, dc] of eight){
            let r = row + dr, c = column + dc, count = 0;
            while(r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === opponent){
                count++;
                r += dr;
                c += dc;
            }
            if (count > 0 && r >= 0 && r < 8 && c >= 0 && c < 8 && board[r][c] === color) return true;
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
