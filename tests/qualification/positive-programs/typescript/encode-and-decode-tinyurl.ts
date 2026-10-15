// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const byUrl = new Map(), byCode = new Map();
        let next = 1;
        return operations.map((o)=>{
            if (o.op === "decode") return byCode.get(o.code) ?? null;
            if (!byUrl.has(o.url)) {
                const code = "u/" + (next++).toString(36);
                byUrl.set(o.url, code);
                byCode.set(code, o.url);
            }
            return byUrl.get(o.url);
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
