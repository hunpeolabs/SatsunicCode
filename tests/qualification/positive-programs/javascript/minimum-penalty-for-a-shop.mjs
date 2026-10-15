// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ customers })=>{
        let penalty = [
            ...customers
        ].filter((c)=>c === "Y").length, best = penalty, hour = 0;
        for(let i = 0; i < customers.length; i++){
            penalty += customers[i] === "N" ? 1 : -1;
            if (penalty < best) {
                best = penalty;
                hour = i + 1;
            }
        }
        return hour;
    };
export function solve(data) { return implementation(data); }
