// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
function informReference(d) {
    const children = Array.from({
        length: d.manager.length
    }, ()=>[]);
    d.manager.forEach((p, i)=>{
        if (p !== -1) children[p].push(i);
    });
    const queue = [
        [
            d.head,
            0
        ]
    ];
    let answer = 0;
    for(let i = 0; i < queue.length; i++){
        const [employee, arrival] = queue[i];
        answer = Math.max(answer, arrival);
        for (const child of children[employee])queue.push([
            child,
            arrival + d.informTime[employee]
        ]);
    }
    return answer;
}

const implementation = informReference;
export function solve(data: unknown): unknown { return implementation(data); }
