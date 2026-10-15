// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
function spiralWalk(rows, columns) {
    if (!rows || !columns) return [];
    const seen = Array.from({
        length: rows
    }, ()=>Array(columns).fill(false)), result = [], steps = [
        [
            0,
            1
        ],
        [
            1,
            0
        ],
        [
            0,
            -1
        ],
        [
            -1,
            0
        ]
    ];
    let row = 0, column = 0, direction = 0;
    for(let used = 0; used < rows * columns; used++){
        result.push([
            row,
            column
        ]);
        seen[row][column] = true;
        let nextRow = row + steps[direction][0], nextColumn = column + steps[direction][1];
        if (nextRow < 0 || nextRow >= rows || nextColumn < 0 || nextColumn >= columns || seen[nextRow][nextColumn]) {
            direction = (direction + 1) % 4;
            nextRow = row + steps[direction][0];
            nextColumn = column + steps[direction][1];
        }
        row = nextRow;
        column = nextColumn;
    }
    return result;
}

const implementation = ({ size })=>{
        const result = Array.from({
            length: size
        }, ()=>Array(size).fill(0));
        let value = 1;
        for (const [r, c] of spiralWalk(size, size))result[r][c] = value++;
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
