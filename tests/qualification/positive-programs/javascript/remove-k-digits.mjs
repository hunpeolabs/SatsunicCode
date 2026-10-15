// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.
const trimZeros = (s)=>s.replace(/^0+/, "") || "0";

const implementation = ({ digits, k })=>{
        const stack = [];
        let remaining = k;
        for (const digit of digits){
            while(remaining && stack.length && stack.at(-1) > digit){
                stack.pop();
                remaining--;
            }
            stack.push(digit);
        }
        stack.length -= remaining;
        return trimZeros(stack.join(""));
    };
export function solve(data) { return implementation(data); }
