// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
const bigGcd = (a, b)=>{
    a = a < 0n ? -a : a;
    b = b < 0n ? -b : b;
    while(b)[a, b] = [
        b,
        a % b
    ];
    return a;
};

function maximumLine(points) {
    let best = 0;
    for(let i = 0; i < points.length; i++){
        const slopes = new Map();
        let same = 1, group = 0;
        for(let j = 0; j < points.length; j++)if (i !== j) {
            let dx = BigInt(points[j][0]) - BigInt(points[i][0]), dy = BigInt(points[j][1]) - BigInt(points[i][1]);
            if (dx === 0n && dy === 0n) {
                same++;
                continue;
            }
            const divisor = bigGcd(dx, dy);
            dx /= divisor;
            dy /= divisor;
            if (dx < 0n || dx === 0n && dy < 0n) {
                dx = -dx;
                dy = -dy;
            }
            const key = dx + "," + dy, count = (slopes.get(key) ?? 0) + 1;
            slopes.set(key, count);
            group = Math.max(group, count);
        }
        best = Math.max(best, same + group);
    }
    return best;
}

const implementation = ({ points })=>maximumLine(points);
export function solve(data: unknown): unknown { return implementation(data); }
