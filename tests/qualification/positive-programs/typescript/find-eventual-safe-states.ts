// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ graph })=>{
        const reverse = Array.from({
            length: graph.length
        }, ()=>[]), degree = graph.map((list)=>list.length), queue = [];
        for(let v = 0; v < graph.length; v++){
            if (!degree[v]) queue.push(v);
            for (const w of graph[v])reverse[w].push(v);
        }
        for(let at = 0; at < queue.length; at++)for (const pre of reverse[queue[at]]){
            degree[pre] = degree[pre] - 1;
            if (!degree[pre]) queue.push(pre);
        }
        return queue.sort((a, b)=>a - b);
    };
export function solve(data: unknown): unknown { return implementation(data); }
