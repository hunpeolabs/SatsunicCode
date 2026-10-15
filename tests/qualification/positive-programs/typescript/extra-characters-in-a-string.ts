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

const implementation = ({ text, dictionary })=>{
        const root = trie();
        for (const word of dictionary)insert(root, word);
        const dp = Array(text.length + 1).fill(0);
        for(let i = text.length - 1; i >= 0; i--){
            dp[i] = 1 + dp[i + 1];
            let node = root;
            for(let j = i; j < text.length; j++){
                node = node.children.get(text[j]);
                if (!node) break;
                if (node.word !== null) dp[i] = Math.min(dp[i], dp[j + 1]);
            }
        }
        return dp[0];
    };
export function solve(data: unknown): unknown { return implementation(data); }
