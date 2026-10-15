// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ scores, ages })=>{
        const players = scores.map((score, i)=>({
                score,
                age: ages[i]
            })).sort((a, b)=>a.age - b.age || a.score - b.score), dp = players.map((p)=>p.score);
        for(let i = 0; i < players.length; i++)for(let j = 0; j < i; j++)if (players[j].score <= players[i].score) dp[i] = Math.max(dp[i], dp[j] + players[i].score);
        return Math.max(0, ...dp);
    };
export function solve(data: unknown): unknown { return implementation(data); }
