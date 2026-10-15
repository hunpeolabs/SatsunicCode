// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: two-pointers; no author/oracle/bank imports at learner runtime.
function isPalindrome(s, left, right) {
    while(left < right)if (s[left++] !== s[right--]) return false;
    return true;
}

const implementation = ({ text })=>{
        let i = 0, j = text.length - 1;
        while(i < j){
            if (text[i] !== text[j]) return isPalindrome(text, i + 1, j) || isPalindrome(text, i, j - 1);
            i++;
            j--;
        }
        return true;
    };
export function solve(data: unknown): unknown { return implementation(data); }
