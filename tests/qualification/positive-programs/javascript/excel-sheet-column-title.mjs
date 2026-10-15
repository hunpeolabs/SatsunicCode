// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.


const implementation = ({ number })=>{
        let value = number, result = "";
        while(value){
            value--;
            result = String.fromCharCode(65 + value % 26) + result;
            value = Math.floor(value / 26);
        }
        return result;
    };
export function solve(data) { return implementation(data); }
