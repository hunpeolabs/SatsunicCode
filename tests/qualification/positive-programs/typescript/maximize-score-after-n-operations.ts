// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.
function gcd(a, b) {
    while(b)[a, b] = [
        b,
        a % b
    ];
    return a;
}

const implementation = ({ numbers })=>{
        const m = numbers.length, size = 1 << m, gcds = numbers.map((a)=>numbers.map((b)=>gcd(a, b))), dp = Array(size).fill(-Infinity), bits = new Uint8Array(size);
        for(let mask = 1; mask < size; mask++)bits[mask] = bits[mask >> 1] + (mask & 1);
        dp[0] = 0;
        for(let mask = 0; mask < size; mask++)if (Number.isFinite(dp[mask])) {
            const operation = bits[mask] / 2 + 1;
            for(let i = 0; i < m; i++)if (!(mask & 1 << i)) {
                for(let j = i + 1; j < m; j++)if (!(mask & 1 << j)) {
                    const next = mask | 1 << i | 1 << j;
                    dp[next] = Math.max(dp[next], dp[mask] + operation * gcds[i][j]);
                }
            }
        }
        return dp[size - 1];
    };
export function solve(data: unknown): unknown { return implementation(data); }
