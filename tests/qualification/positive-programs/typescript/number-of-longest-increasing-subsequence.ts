// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-1d; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        if (!values.length) return "0";
        const lengths = Array(values.length).fill(1), ways = Array(values.length).fill(1n);
        for(let i = 0; i < values.length; i++)for(let j = 0; j < i; j++)if (values[j] < values[i]) {
            if (lengths[j] + 1 > lengths[i]) {
                lengths[i] = lengths[j] + 1;
                ways[i] = ways[j];
            } else if (lengths[j] + 1 === lengths[i]) ways[i] = ways[i] + ways[j];
        }
        const longest = Math.max(...lengths);
        return ways.reduce((sum, count, i)=>sum + (lengths[i] === longest ? count : 0n), 0n).toString();
    };
export function solve(data: unknown): unknown { return implementation(data); }
