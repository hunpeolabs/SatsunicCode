// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ prices })=>{
        let low = Infinity, best = 0;
        for (const p of prices){
            best = Math.max(best, p - low);
            low = Math.min(low, p);
        }
        return best;
    };
export function solve(data) { return implementation(data); }
