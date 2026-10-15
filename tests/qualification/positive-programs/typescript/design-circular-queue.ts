// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.
function ringTrace({ capacity, operations }, wasteSlot = false) {
    const slots = Array(capacity);
    let front = 0, count = 0;
    const usable = capacity - (wasteSlot ? 1 : 0);
    return operations.map((operation)=>{
        switch(operation.op){
            case "enQueue":
                if (count === usable) return false;
                slots[(front + count) % capacity] = operation.value;
                count++;
                return true;
            case "deQueue":
                if (!count) return false;
                front = (front + 1) % capacity;
                count--;
                return true;
            case "Front":
                return count ? slots[front] : -1;
            case "Rear":
                return count ? slots[(front + count - 1) % capacity] : -1;
            case "isEmpty":
                return count === 0;
            default:
                return count === usable;
        }
    });
}

const implementation = (input)=>ringTrace(input);
export function solve(data: unknown): unknown { return implementation(data); }
