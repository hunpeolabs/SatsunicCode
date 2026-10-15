// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: linked-list; no author/oracle/bank imports at learner runtime.


const implementation = ({ values })=>{
        let slow = 0, fast = 0;
        do {
            slow = values[slow];
            fast = values[values[fast]];
        }while (slow !== fast)
        slow = 0;
        while(slow !== fast){
            slow = values[slow];
            fast = values[fast];
        }
        return slow;
    };
export function solve(data: unknown): unknown { return implementation(data); }
