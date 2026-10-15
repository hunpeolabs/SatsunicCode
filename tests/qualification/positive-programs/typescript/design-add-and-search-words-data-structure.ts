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

const implementation = ({ operations })=>{
        const root = trie();
        return operations.map((op)=>{
            if (op.op === "addWord") {
                insert(root, op.word);
                return null;
            }
            const search = (node, i)=>{
                if (i === op.pattern.length) return node.word !== null;
                const c = op.pattern[i];
                if (c !== ".") {
                    const next = node.children.get(c);
                    return !!next && search(next, i + 1);
                }
                return [
                    ...node.children.values()
                ].some((child)=>search(child, i + 1));
            };
            return search(root, 0);
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
