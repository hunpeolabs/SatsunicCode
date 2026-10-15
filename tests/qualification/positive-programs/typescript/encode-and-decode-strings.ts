// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.
function encodeDecode(input) {
    if (input.mode === "encode") return input.data.map((s)=>`${s.length}:${s}`).join("");
    const out = [];
    let pos = 0, total = 0;
    while(pos < input.data.length){
        let digits = "";
        while(pos < input.data.length && input.data[pos] >= "0" && input.data[pos] <= "9")digits += input.data[pos++];
        if (!digits || digits.length > 1 && digits[0] === "0" || input.data[pos++] !== ":") return null;
        const length = Number(digits);
        if (!Number.isSafeInteger(length) || length > 800 || pos + length > input.data.length) return null;
        out.push(input.data.slice(pos, pos + length));
        pos += length;
        total += length;
        if (out.length > 20 || total > 800) return null;
    }
    return out;
}

const implementation = encodeDecode;
export function solve(data: unknown): unknown { return implementation(data); }
