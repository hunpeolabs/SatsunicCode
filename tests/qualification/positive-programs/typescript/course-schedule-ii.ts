// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.
function kahn(n, prerequisites) {
    const graph = Array.from({
        length: n
    }, ()=>[]), degree = Array(n).fill(0);
    for (const [course, pre] of prerequisites){
        graph[pre].push(course);
        degree[course] = degree[course] + 1;
    }
    const queue = [];
    for(let i = 0; i < n; i++)if (!degree[i]) queue.push(i);
    for(let at = 0; at < queue.length; at++)for (const next of graph[queue[at]]){
        degree[next] = degree[next] - 1;
        if (!degree[next]) queue.push(next);
    }
    return queue;
}

const implementation = ({ numCourses, prerequisites })=>{
        const order = kahn(numCourses, prerequisites);
        return order.length === numCourses ? order : [];
    };
export function solve(data: unknown): unknown { return implementation(data); }
