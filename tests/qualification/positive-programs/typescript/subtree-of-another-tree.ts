// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function tokens(t) {
    const out = [], map = mapTree(t), stack = [
        t.root
    ];
    while(stack.length){
        const at = stack.pop();
        if (at === null) out.push("#");
        else {
            const n = map.get(at);
            out.push("v:" + n.value);
            stack.push(n.right, n.left);
        }
    }
    return out;
}

const implementation = ({ tree, subtree })=>{
        if (subtree.root === null) return true;
        const haystack = tokens(tree), needle = tokens(subtree), prefix = Array(needle.length).fill(0);
        for(let i = 1, matched = 0; i < needle.length; i++){
            while(matched && needle[i] !== needle[matched])matched = prefix[matched - 1];
            if (needle[i] === needle[matched]) matched++;
            prefix[i] = matched;
        }
        for(let i = 0, matched = 0; i < haystack.length; i++){
            while(matched && haystack[i] !== needle[matched])matched = prefix[matched - 1];
            if (haystack[i] === needle[matched]) matched++;
            if (matched === needle.length) return true;
        }
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
