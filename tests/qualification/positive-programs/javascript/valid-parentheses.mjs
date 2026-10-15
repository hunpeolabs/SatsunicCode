// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ text })=>{
        const pending = [];
        const match = {
            ")": "(",
            "]": "[",
            "}": "{"
        };
        for (const c of text){
            if ("([{".includes(c)) pending.push(c);
            else if (pending.pop() !== match[c]) return false;
        }
        return pending.length === 0;
    };
export function solve(data) { return implementation(data); }
