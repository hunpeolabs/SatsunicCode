// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ digits })=>{
        function following(start, previous) {
            if (start === digits.length) return true;
            if (previous === 0n) return false;
            const expected = previous - 1n;
            let value = 0n;
            for(let end = start; end < digits.length; end++){
                value = value * 10n + BigInt(digits[end]);
                if (value > expected) break;
                if (value === expected && following(end + 1, value)) return true;
            }
            return false;
        }
        for(let cut = 1; cut < digits.length; cut++)if (following(cut, BigInt(digits.slice(0, cut)))) return true;
        return false;
    };
export function solve(data: unknown): unknown { return implementation(data); }
