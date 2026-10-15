// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
const byId = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

function pathNumbers(t) {
    const by = byId(t), stack = [
        [
            t.root,
            0n
        ]
    ];
    let sum = 0n;
    while(stack.length){
        const [current, prefix] = stack.pop();
        if (current === null) continue;
        const n = by.get(current), next = prefix * 10n + BigInt(n.value);
        if (n.left === null && n.right === null) sum += next;
        else stack.push([
            n.left,
            next
        ], [
            n.right,
            next
        ]);
    }
    return String(sum);
}

const implementation = (d)=>pathNumbers(d.tree);
export function solve(data: unknown): unknown { return implementation(data); }
