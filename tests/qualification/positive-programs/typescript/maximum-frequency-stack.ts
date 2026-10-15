// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: stack; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const frequencies = new Map(), groups = new Map();
        let maximum = 0;
        return operations.map((operation)=>{
            if (operation.op === "push") {
                const frequency = (frequencies.get(operation.value) ?? 0) + 1;
                frequencies.set(operation.value, frequency);
                const group = groups.get(frequency) ?? [];
                group.push(operation.value);
                groups.set(frequency, group);
                maximum = Math.max(maximum, frequency);
                return null;
            }
            if (!maximum) return null;
            const group = groups.get(maximum), value = group.pop();
            frequencies.set(value, frequencies.get(value) - 1);
            if (!group.length) maximum--;
            return value;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
