// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ board })=>{
        const rows = Array.from({
            length: 9
        }, ()=>new Set()), cols = Array.from({
            length: 9
        }, ()=>new Set()), boxes = Array.from({
            length: 9
        }, ()=>new Set());
        for(let r = 0; r < 9; r++)for(let c = 0; c < 9; c++){
            const v = board[r][c], b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
            if (v === ".") continue;
            if (rows[r].has(v) || cols[c].has(v) || boxes[b].has(v)) return false;
            rows[r].add(v);
            cols[c].add(v);
            boxes[b].add(v);
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
