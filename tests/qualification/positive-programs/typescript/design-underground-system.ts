// @ts-nocheck -- standalone qualification runtime asset; Node strips types, no application type-safety claim.
// Generated owned algorithm fixture; regenerate with javascript/prepare-programs.cjs.
// Adapted algorithm family: arrays-c; no author/oracle/bank imports at learner runtime.


const implementation = ({ operations })=>{
        const active = new Map(), routes = new Map();
        return operations.map((o)=>{
            if (o.op === "checkIn") {
                active.set(o.id, {
                    station: o.station,
                    time: o.time
                });
                return null;
            }
            if (o.op === "checkOut") {
                const start = active.get(o.id);
                active.delete(o.id);
                const key = JSON.stringify([
                    start.station,
                    o.station
                ]), old = routes.get(key) ?? {
                    totalTime: 0,
                    tripCount: 0
                };
                routes.set(key, {
                    totalTime: old.totalTime + o.time - start.time,
                    tripCount: old.tripCount + 1
                });
                return null;
            }
            return routes.get(JSON.stringify([
                o.from,
                o.to
            ])) ?? null;
        });
    };
export function solve(data: unknown): unknown { return implementation(data); }
