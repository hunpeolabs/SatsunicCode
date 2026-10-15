// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ encoded })=>{
        const frames = [];
        let current = "", count = 0;
        for (const c of encoded){
            if (/[0-9]/.test(c)) count = count * 10 + Number(c);
            else if (c === "[") {
                frames.push({
                    prefix: current,
                    count
                });
                current = "";
                count = 0;
            } else if (c === "]") {
                const frame = frames.pop();
                current = frame.prefix + current.repeat(frame.count);
            } else current += c;
        }
        return current;
    };
export function solve(data: unknown): unknown { return implementation(data); }
