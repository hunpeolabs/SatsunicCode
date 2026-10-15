// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ bed, count })=>{
        let last = -2, added = 0;
        for(let i = 0; i < bed.length; i++){
            if (bed[i] === 1) last = i;
            else if (i - last > 1 && bed[i + 1] !== 1) {
                added++;
                last = i;
            }
        }
        return added >= count;
    };
export function solve(data) { return implementation(data); }
