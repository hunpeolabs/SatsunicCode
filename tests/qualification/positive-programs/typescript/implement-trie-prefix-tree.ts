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

function find(root, word) {
    let node = root;
    for (const c of word){
        node = node.children.get(c);
        if (!node) return undefined;
    }
    return node;
}

const implementation = ({ operations })=>{
        const root = trie();
        return operations.map((op)=>{
            if (op.op === "insert") {
                insert(root, op.word);
                return null;
            }
            if (op.op === "search") return find(root, op.word)?.word === op.word;
            return !!find(root, op.prefix);
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
