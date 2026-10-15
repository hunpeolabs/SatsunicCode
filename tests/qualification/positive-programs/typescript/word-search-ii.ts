// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: tries-heap; no author/oracle/bank imports at learner runtime.
const trie = ()=>({
        children: new Map(),
        word: null
    });

function insert(root, word) {
    let node = root;
    for (const c of word){
        if (!node.children.has(c)) node.children.set(c, trie());
        node = node.children.get(c);
    }
    node.word = word;
}

const implementation = ({ board, words })=>{
        const root = trie();
        for (const word of words)insert(root, word);
        const found = new Set(), rows = board.length, columns = board[0]?.length ?? 0, used = Array.from({
            length: rows
        }, ()=>Array(columns).fill(false));
        const visit = (row, column, parent)=>{
            if (row < 0 || column < 0 || row >= rows || column >= columns || used[row][column]) return;
            const node = parent.children.get(board[row][column]);
            if (!node) return;
            if (node.word !== null) {
                found.add(node.word);
                node.word = null;
            }
            used[row][column] = true;
            visit(row + 1, column, node);
            visit(row - 1, column, node);
            visit(row, column + 1, node);
            visit(row, column - 1, node);
            used[row][column] = false;
        };
        for(let row = 0; row < rows; row++)for(let column = 0; column < columns; column++)visit(row, column, root);
        return [
            ...found
        ];
    };
export function solve(data: unknown): unknown { return implementation(data); }
