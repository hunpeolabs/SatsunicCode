// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ path })=>{
        const directories = [];
        for (const part of path.split("/"))if (part === "..") directories.pop();
        else if (part && part !== ".") directories.push(part);
        return "/" + directories.join("/");
    };
export function solve(data: unknown): unknown { return implementation(data); }
