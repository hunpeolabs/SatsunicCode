// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-a; no author/oracle/bank imports at learner runtime.


const implementation = ({ emails })=>new Set(emails.map((email)=>{
            const [local, domain] = email.split("@");
            return local.split("+")[0].replaceAll(".", "") + "@" + domain;
        })).size;
export function solve(data: unknown): unknown { return implementation(data); }
