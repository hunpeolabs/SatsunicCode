// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ words, width })=>{
        const lines = [];
        for(let start = 0; start < words.length;){
            let end = start + 1, letters = words[start].length;
            while(end < words.length && letters + words[end].length + end - start <= width){
                letters += words[end].length;
                end++;
            }
            const count = end - start;
            if (end === words.length || count === 1) lines.push(words.slice(start, end).join(" ").padEnd(width, " "));
            else {
                const gaps = count - 1, base = Math.floor((width - letters) / gaps), extra = (width - letters) % gaps;
                let line = words[start];
                for(let i = 1; i < count; i++)line += " ".repeat(base + (i <= extra ? 1 : 0)) + words[start + i];
                lines.push(line);
            }
            start = end;
        }
        return lines;
    };
export function solve(data: unknown): unknown { return implementation(data); }
