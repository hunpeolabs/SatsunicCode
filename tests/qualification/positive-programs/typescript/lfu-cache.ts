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

function lfuTrace({ capacity, operations }) {
    const entries = new Map(), groups = new Map();
    let minimum = 0;
    const group = (frequency)=>{
        let list = groups.get(frequency);
        if (!list) {
            list = bucket();
            groups.set(frequency, list);
        }
        return list;
    };
    const touch = (node)=>{
        const old = node.frequency, list = groups.get(old);
        unlink(list, node);
        if (!list.first) {
            groups.delete(old);
            if (minimum === old) minimum++;
        }
        node.frequency++;
        append(group(node.frequency), node);
    };
    return operations.map((operation)=>{
        const found = entries.get(operation.key);
        if (operation.op === "get") {
            if (!found) return -1;
            touch(found);
            return found.value;
        }
        if (!capacity) return null;
        if (found) {
            found.value = operation.value;
            touch(found);
            return null;
        }
        if (entries.size === capacity) {
            const list = groups.get(minimum), victim = list.first;
            unlink(list, victim);
            entries.delete(victim.key);
            if (!list.first) groups.delete(minimum);
        }
        const node = {
            key: operation.key,
            value: operation.value,
            frequency: 1,
            previous: null,
            next: null
        };
        entries.set(node.key, node);
        append(group(1), node);
        minimum = 1;
        return null;
    });
}

const implementation = lfuTrace;
export function solve(data: unknown): unknown { return implementation(data); }
