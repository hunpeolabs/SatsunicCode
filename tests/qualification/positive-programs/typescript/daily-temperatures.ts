// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ temperatures })=>{
        const answer = Array(temperatures.length).fill(0), waiting = [];
        for(let day = 0; day < temperatures.length; day++){
            while(waiting.length && temperatures[waiting.at(-1)] < temperatures[day]){
                const before = waiting.pop();
                answer[before] = day - before;
            }
            waiting.push(day);
        }
        return answer;
    };
export function solve(data: unknown): unknown { return implementation(data); }
