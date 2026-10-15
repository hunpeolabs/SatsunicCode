// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
const mapTree = (t)=>new Map(t.nodes.map((n)=>[
            n.id,
            n
        ]));

const implementation = (t)=>{
        if (t.root === null) return "";
        const map = mapTree(t), events = [
            t.root
        ], pieces = [];
        while(events.length){
            const event = events.pop();
            if (typeof event === "string") {
                pieces.push(event);
                continue;
            }
            const n = map.get(event);
            pieces.push(String(n.value));
            if (n.right !== null) events.push(")", n.right, "(");
            if (n.left !== null || n.right !== null) events.push(")", n.left ?? "", "(");
        }
        return pieces.join("");
    };
export function solve(data: unknown): unknown { return implementation(data); }
