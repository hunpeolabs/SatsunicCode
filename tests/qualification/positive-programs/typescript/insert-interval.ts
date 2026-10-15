// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: backtracking-intervals; no author/oracle/bank imports at learner runtime.


const implementation = ({ intervals, newInterval })=>{
        const result = [];
        let index = 0, start = newInterval[0], end = newInterval[1];
        while(index < intervals.length && intervals[index][1] < start)result.push([
            ...intervals[index++]
        ]);
        while(index < intervals.length && intervals[index][0] <= end){
            start = Math.min(start, intervals[index][0]);
            end = Math.max(end, intervals[index++][1]);
        }
        result.push([
            start,
            end
        ]);
        while(index < intervals.length)result.push([
            ...intervals[index++]
        ]);
        return result;
    };
export function solve(data: unknown): unknown { return implementation(data); }
