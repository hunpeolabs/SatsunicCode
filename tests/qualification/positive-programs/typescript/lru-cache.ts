// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.
const bucket = ()=>({
        first: null,
        last: null
    });

function unlink(list, node) {
    if (node.previous) node.previous.next = node.next;
    else list.first = node.next;
    if (node.next) node.next.previous = node.previous;
    else list.last = node.previous;
    node.previous = null;
    node.next = null;
}

function append(list, node) {
    node.previous = list.last;
    node.next = null;
    if (list.last) list.last.next = node;
    else list.first = node;
    list.last = node;
}

function lruTrace({ capacity, operations }) {
    const map = new Map(), recent = bucket();
    return operations.map((operation)=>{
        const found = map.get(operation.key);
        if (operation.op === "get") {
            if (!found) return -1;
            unlink(recent, found);
            append(recent, found);
            return found.value;
        }
        if (!capacity) return null;
        if (found) {
            found.value = operation.value;
            unlink(recent, found);
            append(recent, found);
            return null;
        }
        if (map.size === capacity) {
            const victim = recent.first;
            unlink(recent, victim);
            map.delete(victim.key);
        }
        const node = {
            key: operation.key,
            value: operation.value,
            frequency: 1,
            previous: null,
            next: null
        };
        map.set(node.key, node);
        append(recent, node);
        return null;
    });
}

const implementation = lruTrace;
export function solve(data: unknown): unknown { return implementation(data); }
