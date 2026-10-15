// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ a, b })=>{
        const out = [];
        let i = 0, j = 0;
        while(i < a.length || j < b.length)if (j === b.length || i < a.length && a[i] <= b[j]) out.push(a[i++]);
        else out.push(b[j++]);
        return out;
    };
export function solve(data) { return implementation(data); }
