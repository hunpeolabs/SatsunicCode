// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ matrix: m, queries })=>{
        const width = m[0]?.length ?? 0, p = Array.from({
            length: m.length + 1
        }, ()=>Array(width + 1).fill(0));
        for(let i = 0; i < m.length; i++)for(let j = 0; j < width; j++)p[i + 1][j + 1] = m[i][j] + p[i][j + 1] + p[i + 1][j] - p[i][j];
        return queries.map(([a, b, c, d])=>p[c + 1][d + 1] - p[a][d + 1] - p[c + 1][b] + p[a][b]);
    };
export function solve(data: unknown): unknown { return implementation(data); }
