// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: sliding-window; no author/oracle/bank imports at learner runtime.


const implementation = ({ values, k })=>{
        const last = new Map();
        for(let i = 0; i < values.length; i++){
            const j = last.get(values[i]);
            if (j !== undefined && i - j <= k) return true;
            last.set(values[i], i);
        }
        return false;
    };
export function solve(data) { return implementation(data); }
