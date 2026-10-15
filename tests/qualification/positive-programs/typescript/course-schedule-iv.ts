// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: graphs-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ numCourses, prerequisites, queries })=>{
        const reach = Array.from({
            length: numCourses
        }, ()=>Array(numCourses).fill(false));
        for (const [course, pre] of prerequisites)reach[pre][course] = true;
        for(let mid = 0; mid < numCourses; mid++)for(let a = 0; a < numCourses; a++)if (reach[a][mid]) for(let b = 0; b < numCourses; b++)reach[a][b] ||= reach[mid][b];
        return queries.map(([a, b])=>reach[a][b]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
