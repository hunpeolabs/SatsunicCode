// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: math-geometry; no author/oracle/bank imports at learner runtime.
function squareTrace(operations, deduplicate = false) {
    const counts = new Map(), locations = new Map(), result = [];
    const read = (x, y)=>counts.get(x + "," + y) ?? 0;
    for (const operation of operations){
        const [x, y] = operation.point, key = x + "," + y;
        if (operation.op === "add") {
            counts.set(key, deduplicate ? 1 : read(x, y) + 1);
            locations.set(key, operation.point);
            result.push(null);
            continue;
        }
        let total = 0;
        for (const [otherKey, [px, py]] of locations){
            if (px !== x && Math.abs(px - x) === Math.abs(py - y)) total += counts.get(otherKey) * read(x, py) * read(px, y);
        }
        result.push(total);
    }
    return result;
}

const implementation = ({ operations })=>squareTrace(operations);
export function solve(data: unknown): unknown { return implementation(data); }
