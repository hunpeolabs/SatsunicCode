// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: binary-search; no author/oracle/bank imports at learner runtime.


const implementation = ({ text, pattern, removable })=>{
        const removalOrder = Array(text.length).fill(Infinity);
        removable.forEach((index, order)=>{
            removalOrder[index] = order;
        });
        const survives = (count)=>{
            let matched = 0;
            for(let i = 0; i < text.length; i++)if (removalOrder[i] >= count && text[i] === pattern[matched]) matched++;
            return matched === pattern.length;
        };
        let low = 0, high = removable.length;
        while(low < high){
            const middle = Math.ceil((low + high) / 2);
            if (survives(middle)) low = middle;
            else high = middle - 1;
        }
        return low;
    };
export function solve(data: unknown): unknown { return implementation(data); }
