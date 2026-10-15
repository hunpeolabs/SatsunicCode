// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ capacity, cars })=>{
        const left = [
            capacity.big,
            capacity.medium,
            capacity.small
        ];
        return cars.map((type)=>{
            const i = type - 1;
            if (left[i] === 0) return false;
            left[i] = left[i] - 1;
            return true;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
