// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const ranges = [];
        return operations.map((op)=>{
            if (op.op === "getIntervals") return ranges.map((range)=>[
                    ...range
                ]);
            const value = op.value;
            let low = 0, high = ranges.length;
            while(low < high){
                const middle = Math.floor((low + high) / 2);
                if (ranges[middle][0] < value) low = middle + 1;
                else high = middle;
            }
            const index = low, before = ranges[index - 1], after = ranges[index];
            if (before && before[1] >= value || after && after[0] === value) return null;
            const joinLeft = before && before[1] + 1 === value, joinRight = after && after[0] - 1 === value;
            if (joinLeft && joinRight) {
                before[1] = after[1];
                ranges.splice(index, 1);
            } else if (joinLeft) before[1] = value;
            else if (joinRight) after[0] = value;
            else ranges.splice(index, 0, [
                value,
                value
            ]);
            return null;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
