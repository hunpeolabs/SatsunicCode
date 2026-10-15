// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: trees-a; no author/oracle/bank imports at learner runtime.
function balancedBuild(a, lower = false) {
    const nodes = [];
    function build(low, high) {
        if (low === high) return null;
        const middle = lower ? Math.floor((low + high - 1) / 2) : Math.floor((low + high) / 2), id = nodes.length;
        nodes.push({
            id,
            value: a[middle],
            left: null,
            right: null
        });
        nodes[id].left = build(low, middle);
        nodes[id].right = build(middle + 1, high);
        return id;
    }
    const root = build(0, a.length);
    return {
        root,
        nodes
    };
}

const implementation = ({ values })=>balancedBuild(values);
export function solve(data: unknown): unknown { return implementation(data); }
