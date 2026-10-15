// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ n, connections })=>{
        const graph = Array.from({
            length: n
        }, ()=>[]);
        for (const [a, b] of connections){
            graph[a].push([
                b,
                1
            ]);
            graph[b].push([
                a,
                0
            ]);
        }
        const seen = new Set([
            0
        ]), queue = [
            0
        ];
        let cost = 0;
        for(let i = 0; i < queue.length; i++)for (const [next, reverse] of graph[queue[i]])if (!seen.has(next)) {
            seen.add(next);
            queue.push(next);
            cost += reverse;
        }
        return cost;
    };
export function solve(data: unknown): unknown { return implementation(data); }
