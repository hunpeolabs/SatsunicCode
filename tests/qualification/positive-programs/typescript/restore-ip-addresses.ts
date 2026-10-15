// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.
const ipPiece = (s, allowZeros = false)=>s.length >= 1 && s.length <= 3 && (allowZeros || s.length === 1 || s[0] !== "0") && Number(s) <= 255;

const implementation = ({ digits })=>{
        const result = [], parts = [];
        function visit(start) {
            const remaining = 4 - parts.length, length = digits.length - start;
            if (length < remaining || length > 3 * remaining) return;
            if (!remaining) {
                result.push(parts.join("."));
                return;
            }
            for(let size = 1; size <= 3 && start + size <= digits.length; size++){
                const piece = digits.slice(start, start + size);
                if (!ipPiece(piece)) continue;
                parts.push(piece);
                visit(start + size);
                parts.pop();
            }
        }
        visit(0);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
