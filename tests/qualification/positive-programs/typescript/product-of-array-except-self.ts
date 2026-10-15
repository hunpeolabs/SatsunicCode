// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-b; no author/oracle/bank imports at learner runtime.


const implementation = ({ values: a })=>{
        const zeros = a.filter((x)=>x === 0).length;
        if (zeros >= 2) return a.map(()=>0);
        if (zeros === 1) {
            const product = a.filter((v)=>v !== 0).reduce((s, v)=>s * v, 1);
            return a.map((v)=>v === 0 ? product : 0);
        }
        const out = Array(a.length).fill(1);
        let prefix = 1, suffix = 1;
        for(let i = 0; i < a.length; i++){
            out[i] = prefix;
            prefix *= a[i];
        }
        for(let i = a.length - 1; i >= 0; i--){
            out[i] = out[i] * suffix;
            suffix *= a[i];
        }
        return out.map((v)=>v === 0 ? 0 : v);
    };
export function solve(data: unknown): unknown { return implementation(data); }
