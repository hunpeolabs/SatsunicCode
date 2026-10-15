// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-b; no author/oracle/bank imports at learner runtime.
function itinerary(tickets) {
    const a = new Map();
    for (const [s, t] of tickets){
        if (!a.has(s)) a.set(s, []);
        a.get(s).push(t);
    }
    for (const v of a.values())v.sort().reverse();
    const stack = [
        "JFK"
    ], out = [];
    while(stack.length){
        const s = stack.at(-1);
        if (a.get(s)?.length) stack.push(a.get(s).pop());
        else out.push(stack.pop());
    }
    return out.reverse();
}

const implementation = (d)=>itinerary(d.tickets);
export function solve(data: unknown): unknown { return implementation(data); }
