// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function bottomLeft(t) {
    const by = byId(t), queue = [
        t.root
    ];
    let answer = 0;
    for(let begin = 0; begin < queue.length;){
        const end = queue.length;
        answer = by.get(queue[begin]).value;
        for(; begin < end; begin++){
            const n = by.get(queue[begin]);
            if (n.left !== null) queue.push(n.left);
            if (n.right !== null) queue.push(n.right);
        }
    }
    return answer;
}

const implementation = (d)=>bottomLeft(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
