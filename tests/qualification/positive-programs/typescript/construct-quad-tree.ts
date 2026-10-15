// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
function quad(grid) {
    const side = grid.length, prefix = Array.from({
        length: side + 1
    }, ()=>Array(side + 1).fill(0)), nodes = [];
    for(let r = 0; r < side; r++)for(let c = 0; c < side; c++)prefix[r + 1][c + 1] = grid[r][c] + prefix[r][c + 1] + prefix[r + 1][c] - prefix[r][c];
    function build(r, c, size) {
        const sum = prefix[r + size][c + size] - prefix[r][c + size] - prefix[r + size][c] + prefix[r][c], id = nodes.length;
        nodes.push({
            id,
            value: sum === 0 ? 0 : sum === size * size ? 1 : null,
            children: null
        });
        if (sum !== 0 && sum !== size * size) {
            const half = size / 2;
            nodes[id].children = [
                build(r, c, half),
                build(r, c + half, half),
                build(r + half, c, half),
                build(r + half, c + half, half)
            ];
        }
        return id;
    }
    build(0, 0, side);
    return {
        root: 0,
        nodes
    };
}

const implementation = ({ grid })=>quad(grid);
export function solve(data: unknown): unknown { return implementation(data); }
