// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-b; no author/oracle/bank imports at learner runtime.
function lockingReference(parent, operations) {
    const owners = new Map(), children = Array.from({
        length: parent.length
    }, ()=>[]);
    parent.forEach((p, i)=>{
        if (p !== -1) children[p].push(i);
    });
    return operations.map((o)=>{
        if (o.op === "lock") {
            if (owners.has(o.node)) return false;
            owners.set(o.node, o.user);
            return true;
        }
        if (o.op === "unlock") {
            if (owners.get(o.node) !== o.user) return false;
            owners.delete(o.node);
            return true;
        }
        for(let current = o.node; current !== -1; current = parent[current])if (owners.has(current)) return false;
        const stack = [
            ...children[o.node]
        ], locked = [];
        while(stack.length){
            const current = stack.pop();
            if (owners.has(current)) locked.push(current);
            stack.push(...children[current]);
        }
        if (!locked.length) return false;
        for (const current of locked)owners.delete(current);
        owners.set(o.node, o.user);
        return true;
    });
}

const implementation = (d)=>lockingReference(d.parent, d.operations);
export function solve(data: unknown): unknown { return implementation(data); }
