// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.


const implementation = ({ nodes, head })=>{
        const copies = new Map();
        nodes.forEach((node, id)=>copies.set(id, {
                value: node.value,
                next: null,
                random: null
            }));
        nodes.forEach((node, id)=>{
            const copy = copies.get(id);
            copy.next = node.next === null ? null : copies.get(node.next);
            copy.random = node.random === null ? null : copies.get(node.random);
        });
        const order = [];
        for(let node = head === null ? null : copies.get(head); node; node = node.next)order.push(node);
        const positions = new Map(order.map((node, index)=>[
                node,
                index
            ]));
        return {
            values: order.map((node)=>node.value),
            random: order.map((node)=>node.random === null ? null : positions.get(node.random))
        };
    };
export function solve(data: unknown): unknown { return implementation(data); }
