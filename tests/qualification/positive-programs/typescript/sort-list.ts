// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.
function nodeArray(values) {
    const nodes = values.map((value, id)=>({
            id,
            value,
            next: null
        }));
    for(let i = 0; i + 1 < nodes.length; i++)nodes[i].next = nodes[i + 1];
    return nodes;
}

const chain = (values)=>nodeArray(values)[0] ?? null;

function vals(head) {
    const result = [];
    for(let current = head; current; current = current.next)result.push(current.value);
    return result;
}

function merge(a, b) {
    const dummy = {
        id: -1,
        value: 0,
        next: null
    };
    let tail = dummy;
    while(a && b){
        if (a.value <= b.value) {
            tail.next = a;
            a = a.next;
        } else {
            tail.next = b;
            b = b.next;
        }
        tail = tail.next;
    }
    tail.next = a ?? b;
    return dummy.next;
}

function mergeSort(head) {
    if (!head?.next) return head;
    let slow = head, fast = head.next;
    while(fast?.next){
        slow = slow.next;
        fast = fast.next.next;
    }
    const right = slow.next;
    slow.next = null;
    return merge(mergeSort(head), mergeSort(right));
}

const implementation = ({ values })=>vals(mergeSort(chain(values)));
export function solve(data: unknown): unknown { return implementation(data); }
