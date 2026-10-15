// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.


const implementation = ({ piles })=>{
        const suffix = Array(piles.length + 1).fill(0);
        for(let i = piles.length - 1; i >= 0; i--)suffix[i] = suffix[i + 1] + piles[i];
        const memo = new Map();
        function gain(index, m) {
            if (index >= piles.length) return 0;
            if (piles.length - index <= 2 * m) return suffix[index];
            const key = index + "," + m, cached = memo.get(key);
            if (cached !== undefined) return cached;
            let best = 0;
            for(let x = 1; x <= 2 * m; x++)best = Math.max(best, suffix[index] - gain(index + x, Math.max(m, x)));
            memo.set(key, best);
            return best;
        }
        return gain(0, 1);
    };
export function solve(data: unknown): unknown { return implementation(data); }
