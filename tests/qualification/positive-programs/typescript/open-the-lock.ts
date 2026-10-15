// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.
const lockNeighbors = (value)=>{
    const out = [];
    for (const place of [
        1,
        10,
        100,
        1000
    ]){
        const digit = Math.floor(value / place) % 10;
        out.push(value + (digit === 9 ? -9 : 1) * place, value + (digit === 0 ? 9 : -1) * place);
    }
    return out;
};

const implementation = ({ target, deadends })=>{
        const blocked = new Set(deadends.map(Number)), end = Number(target);
        if (blocked.has(0) || blocked.has(end)) return -1;
        const queue = [
            [
                0,
                0
            ]
        ], seen = new Set([
            0
        ]);
        for(let i = 0; i < queue.length; i++){
            const [at, distance] = queue[i];
            if (at === end) return distance;
            for (const next of lockNeighbors(at))if (!blocked.has(next) && !seen.has(next)) {
                seen.add(next);
                queue.push([
                    next,
                    distance + 1
                ]);
            }
        }
        return -1;
    };
export function solve(data: unknown): unknown { return implementation(data); }
