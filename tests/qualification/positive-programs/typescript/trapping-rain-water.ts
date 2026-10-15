// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.


const implementation = ({ heights: a })=>{
        let left = 0, right = a.length - 1, leftMax = 0, rightMax = 0, total = 0;
        while(left <= right){
            leftMax = Math.max(leftMax, a[left]);
            rightMax = Math.max(rightMax, a[right]);
            if (leftMax <= rightMax) {
                total += leftMax - a[left];
                left++;
            } else {
                total += rightMax - a[right];
                right--;
            }
        }
        return total;
    };
export function solve(data: unknown): unknown { return implementation(data); }
