// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: dp-2d; no author/oracle/bank imports at learner runtime.
function counts(word) {
    const zeros = [
        ...word
    ].filter((c)=>c === "0").length;
    return {
        zeros,
        ones: word.length - zeros,
        count: 1
    };
}

const implementation = ({ words, zeros, ones })=>{
        const dp = Array.from({
            length: zeros + 1
        }, ()=>Array(ones + 1).fill(0));
        for (const word of words){
            const cost = counts(word);
            for(let z = zeros; z >= cost.zeros; z--)for(let o = ones; o >= cost.ones; o--)dp[z][o] = Math.max(dp[z][o], 1 + dp[z - cost.zeros][o - cost.ones]);
        }
        return dp[zeros][ones];
    };
export function solve(data: unknown): unknown { return implementation(data); }
