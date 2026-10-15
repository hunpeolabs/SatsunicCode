// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ steps })=>{
        let a = 1n, b = 1n;
        for(let i = 0; i < steps; i++)[a, b] = [
            b,
            a + b
        ];
        return a.toString();
    };
export function solve(data) { return implementation(data); }
